#!/usr/bin/env python3
"""Sincroniza o estado do curso de SIR no Moodle do IPVC.

Lê as credenciais do ficheiro .env na raiz do repositório (não versionado):

    MOODLE_URL=https://elearning.ipvc.pt/ipvc2026
    MOODLE_USER=o-teu-utilizador
    MOODLE_PASS=...

Uso:
    python3 scripts/moodle_sync.py                 # resumo no terminal
    python3 scripts/moodle_sync.py --json          # + docs/moodle/moodle_estado.json
    python3 scripts/moodle_sync.py --json ficheiro.json
    python3 scripts/moodle_sync.py --download docs/moodle/materiais

Dependências: requests, lxml (ver scripts/requirements.txt).
"""

from __future__ import annotations

import argparse
import json
import os
import re
import sys
from datetime import datetime, timezone
from pathlib import Path

import requests
from lxml import html as LH

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_COURSE = "3506"


# ---------------------------------------------------------------- utilidades


def load_env(path: Path | None = None) -> dict[str, str]:
    """Lê .env simples (KEY=VALOR) e deixa o ambiente sobrepor-se."""
    path = path or ROOT / ".env"
    data: dict[str, str] = {}
    if path.exists():
        for raw in path.read_text(encoding="utf-8").splitlines():
            line = raw.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, value = line.split("=", 1)
            data[key.strip()] = value.strip().strip('"').strip("'")
    for key in ("MOODLE_URL", "MOODLE_USER", "MOODLE_PASS", "MOODLE_COURSE_ID"):
        if os.environ.get(key):
            data[key] = os.environ[key]
    missing = [k for k in ("MOODLE_URL", "MOODLE_USER", "MOODLE_PASS") if not data.get(k)]
    if missing:
        sys.exit(
            "Faltam variáveis no .env: "
            + ", ".join(missing)
            + "\nCopia .env.example para .env e preenche as credenciais."
        )
    data["MOODLE_URL"] = data["MOODLE_URL"].rstrip("/")
    data.setdefault("MOODLE_COURSE_ID", DEFAULT_COURSE)
    return data


def text(el) -> str:
    return re.sub(r"\s+", " ", " ".join(el.xpath(".//text()"))).strip()


def module_type(activity) -> str:
    for cls in activity.get("class", "").split():
        if cls.startswith("modtype_"):
            return cls.removeprefix("modtype_")
    return "?"


# -------------------------------------------------------------------- Moodle


class Moodle:
    def __init__(self, base: str, user: str, password: str):
        self.base = base.rstrip("/")
        self.session = requests.Session()
        self.session.headers["User-Agent"] = (
            "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 "
            "(KHTML, like Gecko) Chrome/131.0 Safari/537.36"
        )
        self.user = user
        self.password = password

    def login(self) -> None:
        resp = self.session.get(f"{self.base}/login/index.php", timeout=30)
        token = re.search(r'name="logintoken" value="([^"]+)"', resp.text)
        data = {"username": self.user, "password": self.password, "anchor": ""}
        if token:
            data["logintoken"] = token.group(1)
        resp = self.session.post(
            f"{self.base}/login/index.php", data=data, timeout=30
        )
        if "/login/index.php" in resp.url and "loginerrormessage" in resp.text:
            sys.exit("Login falhou: verifica MOODLE_USER/MOODLE_PASS no .env.")

    def get(self, path: str) -> requests.Response:
        url = path if path.startswith("http") else f"{self.base}/{path.lstrip('/')}"
        return self.session.get(url, timeout=60)

    def html(self, path: str) -> LH.HtmlElement:
        return LH.fromstring(self.get(path).text)


# ------------------------------------------------------------------- parsers


def parse_course(doc: LH.HtmlElement) -> list[dict]:
    sections = []
    seen: set[str] = set()
    for sec in doc.xpath('//li[contains(@class,"course-section")]'):
        name = text(sec.xpath('.//h3[contains(@class,"sectionname")]')[0]) if sec.xpath(
            './/h3[contains(@class,"sectionname")]'
        ) else ""
        activities = []
        for act in sec.xpath('.//li[contains(@class,"activity")]'):
            mid = act.get("id", "")
            if mid in seen:  # a subsection repete os filhos no XPath
                continue
            seen.add(mid)
            link = act.xpath('.//a[contains(@class,"aalink")]')
            label = text(link[0]) if link else ""
            label = re.sub(r"^Select activity\s+", "", label)
            dates = " ".join(
                text(d)
                for d in act.xpath(
                    './/div[contains(@class,"activity-dates") or contains(@class,"activitydates")]'
                )
            ).strip()
            activities.append(
                {
                    "id": mid,
                    "tipo": module_type(act),
                    "nome": label or text(act)[:120],
                    "url": link[0].get("href") if link else "",
                    "datas": dates,
                }
            )
        sections.append({"nome": name or "(sem nome)", "id": sec.get("id", ""), "atividades": activities})
    return sections


def parse_announcements(doc: LH.HtmlElement) -> list[dict]:
    items = []
    for row in doc.xpath('//tr[.//a[contains(@href,"discuss.php")]]'):
        link = row.xpath('.//a[contains(@href,"discuss.php")]')
        if not link:
            continue
        cells = [text(td) for td in row.xpath("./td")]
        items.append(
            {
                "titulo": text(link[0]),
                "url": link[0].get("href", ""),
                "autor": cells[2] if len(cells) > 2 else "",
                "ultimo_post": cells[3] if len(cells) > 3 else "",
            }
        )
    return items


def parse_workshop(doc: LH.HtmlElement) -> dict:
    phases = []
    current_seen = False
    for phase in doc.xpath('//dt[contains(@class,"phase")]'):
        title = phase.xpath('.//*[contains(@class,"phasetitle")]')
        if not title:
            continue
        classes = phase.get("class", "").split()
        current = "active" in classes and "nonactive" not in classes
        if current:
            current_seen = True
            state = "atual"
        elif current_seen:
            state = "por iniciar"
        else:
            state = "concluída"
        phases.append({"fase": text(title[0]), "estado": state})
    body = text(doc.xpath('//div[@id="region-main"]')[0]) if doc.xpath('//div[@id="region-main"]') else ""
    if "You have not submitted your work yet" in body:
        submissao = "não submetido"
    elif "has been submitted" in body or "Submitted" in body:
        submissao = "submetido"
    else:
        submissao = "desconhecido"
    total = pending = None
    m = re.search(r"total:\s*(\d+)\s*pending:\s*(\d+)", body)
    if m:
        total, pending = int(m.group(1)), int(m.group(2))
    avaliacoes = []
    for link in doc.xpath('//a[contains(@href,"submission.php?cmid")]'):
        href = link.get("href", "")
        if re.search(r"[?&]id=\d+", href):
            avaliacoes.append({"titulo": text(link), "url": href})
    return {
        "submissao": submissao,
        "avaliacoes_atribuidas": total,
        "avaliacoes_pendentes": pending,
        "fases": phases,
        "submissoes_avaliadas": avaliacoes,
    }


def parse_assignments(course_doc: LH.HtmlElement, moodle: Moodle) -> list[dict]:
    out = []
    for act in course_doc.xpath('//li[contains(@class,"activity")]'):
        if module_type(act) != "assign":
            continue
        mid = act.get("id", "").removeprefix("module-")
        name = text(act.xpath('.//a[contains(@class,"aalink")]')[0]) if act.xpath(
            './/a[contains(@class,"aalink")]'
        ) else ""
        try:
            doc = moodle.html(f"/mod/assign/view.php?id={mid}")
        except Exception:
            continue
        status = "desconhecido"
        if doc.xpath('//*[contains(@class,"submissionstatussubmitted")]'):
            status = "submetido"
        elif doc.xpath('//*[contains(@class,"submissionstatusnotsubmitted")]'):
            status = "não submetido"
        out.append({"id": mid, "nome": name, "estado": status})
    return out


def parse_grades(doc: LH.HtmlElement) -> list[dict]:
    def cell(tr, name: str) -> str:
        found = tr.xpath(f'./td[contains(@class,"column-{name}")]|./th[contains(@class,"column-{name}")]')
        if not found:
            return ""
        value = text(found[0])
        return re.sub(r"\s*Actions?(\s+Grade analysis)?\s*", " ", value).strip(" -")

    rows = []
    for tr in doc.xpath('//table[contains(@class,"user-grade")]//tr'):
        item = cell(tr, "itemname")
        if not item or tr.xpath("./th[contains(@class,'header')]"):
            continue
        rows.append(
            {
                "item": item,
                "peso": cell(tr, "weight"),
                "nota": cell(tr, "grade"),
                "escala": cell(tr, "range"),
                "percentagem": cell(tr, "percentage"),
            }
        )
    return rows


# --------------------------------------------------------------------- main


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--json", nargs="?", const=str(ROOT / "docs" / "moodle" / "moodle_estado.json"), metavar="FICHEIRO")
    ap.add_argument("--download", metavar="DIR", help="descarrega os ficheiros (resources) do curso para DIR")
    args = ap.parse_args()

    env = load_env()
    m = Moodle(env["MOODLE_URL"], env["MOODLE_USER"], env["MOODLE_PASS"])
    m.login()

    course_id = env["MOODLE_COURSE_ID"]
    course = m.html(f"/course/view.php?id={course_id}")
    title = text(course.xpath("//title")[0]) if course.xpath("//title") else ""
    sections = parse_course(course)

    state = {
        "recolhido_em": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "curso": {"id": course_id, "titulo": title, "url": f"{env['MOODLE_URL']}/course/view.php?id={course_id}"},
        "seccoes": sections,
        "anuncios": [],
        "workshop": {},
        "trabalhos": [],
        "notas": [],
    }

    try:
        state["anuncios"] = parse_announcements(m.html("/mod/forum/view.php?id=" + course_id))
    except Exception as exc:  # noqa: BLE001
        print(f"aviso: anúncios não lidos ({exc})", file=sys.stderr)

    for act in [a for s in sections for a in s["atividades"]]:
        if act["tipo"] == "workshop" and act["url"]:
            try:
                state["workshop"] = parse_workshop(LH.fromstring(m.get(act["url"]).text))
            except Exception as exc:  # noqa: BLE001
                print(f"aviso: workshop não lido ({exc})", file=sys.stderr)
            break

    state["trabalhos"] = parse_assignments(course, m)

    try:
        state["notas"] = parse_grades(m.html(f"/grade/report/user/index.php?id={course_id}"))
    except Exception as exc:  # noqa: BLE001
        print(f"aviso: notas não lidas ({exc})", file=sys.stderr)

    # ------------------------------------------------------------- resumo
    print(f"Curso: {title}")
    print(f"Recolhido em: {state['recolhido_em']}\n")
    for sec in sections:
        if not sec["atividades"]:
            continue
        print(f"## {sec['nome']}")
        for act in sec["atividades"]:
            extra = f"  [{act['datas']}]" if act["datas"] else ""
            print(f"   - ({act['tipo']}) {act['nome']}{extra}")
        print()

    if state["anuncios"]:
        print("## Anúncios")
        for a in state["anuncios"]:
            print(f"   - {a['titulo']} — {a['autor']} ({a['ultimo_post']})")
        print()

    if state["workshop"]:
        w = state["workshop"]
        print("## Workshop Pitch Fase 1")
        print(f"   - Submissão: {w['submissao']}")
        if w.get("avaliacoes_atribuidas") is not None:
            print(f"   - Avaliações: {w['avaliacoes_atribuidas'] - w['avaliacoes_pendentes']}/{w['avaliacoes_atribuidas']} feitas")
        for f in w["fases"]:
            print(f"   - {f['fase']}: {f['estado']}")
        print()

    if state["trabalhos"]:
        print("## Trabalhos")
        for t in state["trabalhos"]:
            print(f"   - {t['nome']}: {t['estado']}")
        print()

    if state["notas"]:
        print("## Notas")
        for n in state["notas"]:
            print(f"   - {n['item']}: {n['nota']} {n['percentagem']}".rstrip())
        print()

    if args.json:
        out = Path(args.json)
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(json.dumps(state, ensure_ascii=False, indent=2), encoding="utf-8")
        print(f"JSON escrito em {out}")

    if args.download:
        dest = Path(args.download)
        dest.mkdir(parents=True, exist_ok=True)
        for act in [a for s in sections for a in s["atividades"] if a["tipo"] == "resource"]:
            if not act["url"]:
                continue
            resp = m.get(act["url"])
            disposition = resp.headers.get("content-disposition", "")
            fname = re.search(r'filename="?([^";]+)"?', disposition)
            name = fname.group(1) if fname else re.sub(r"[^\w.-]+", "_", act["nome"]) + ".bin"
            target = dest / name
            target.write_bytes(resp.content)
            print(f"descarregado: {target}")


if __name__ == "__main__":
    main()
