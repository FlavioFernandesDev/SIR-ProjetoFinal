// IPVC brand glyphs (dot + stroke) as crisp PNGs
const sharp = require('sharp');
const W = 240, H = 72, SW = 9;
const paths = {
  dash:   'M40 36 H228',
  zigzag: 'M40 44 L62 24 L84 44 L106 24 L128 44 L150 24 L172 44 L194 24 L216 44',
  square: 'M40 46 H72 V26 H108 V46 H144 V26 H180 V46 H200 V26 H228',
  arches: 'M40 50 V40 a18 18 0 0 1 36 0 V50 M76 40 a18 18 0 0 1 36 0 V50 M112 40 a18 18 0 0 1 36 0 V50 M148 40 a18 18 0 0 1 36 0 V50 M184 40 a18 18 0 0 1 36 0 V50',
  wave:   'M40 40 C60 16 80 16 100 36 S140 58 160 36 S200 14 222 36',
};
const make = async (name, d, color, dot) => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
    <circle cx="16" cy="${name==='dash'?36:name==='zigzag'?34:name==='square'?36:name==='arches'?45:36}" r="8" fill="${dot}"/>
    <path d="${d}" fill="none" stroke="${color}" stroke-width="${SW}" stroke-linecap="${name==='square'?'butt':'round'}" stroke-linejoin="${name==='square'?'miter':'round'}"/></svg>`;
  await sharp(Buffer.from(svg), { density: 600 }).png().toFile(`assets/g-${name}-${color.slice(1)}.png`);
};
(async () => {
  await make('dash', paths.dash, '#141414', '#141414');
  await make('dash', paths.dash, '#ffffff', '#ffffff');
  await make('dash', paths.dash, '#009877', '#009877');
  await make('zigzag', paths.zigzag, '#E41917', '#E41917');
  await make('square', paths.square, '#F3AB00', '#F3AB00');
  await make('arches', paths.arches, '#009877', '#009877');
  await make('wave', paths.wave, '#004899', '#004899');
  console.log('ok');
})();
(async () => {
  await make('zigzag', paths.zigzag, '#E0AEB3', '#E0AEB3');
  await make('wave', paths.wave, '#888585', '#888585');
  await make('dash', paths.dash, '#888585', '#888585');
})();
