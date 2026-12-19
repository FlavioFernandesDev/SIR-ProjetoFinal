// `ng build` troca este ficheiro pelo environment.prod.ts (ver fileReplacements no angular.json).

export const environment = {
  production: false,
  // Em desenvolvimento a API é pedida ao próprio `ng serve`, que a reencaminha para
  // o backend em http://localhost:3000 (ver proxy.conf.json). Assim não há problemas de CORS.
  apiUrl: '/api',
};
