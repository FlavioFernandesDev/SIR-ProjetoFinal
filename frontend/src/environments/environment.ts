// `ng build` troca este ficheiro pelo environment.prod.ts (ver fileReplacements no angular.json).

export const environment = {
  production: false,
  // O browser chama o backend diretamente. A API aceita pedidos de outras origens (CORS em backend/src/app.js).
  apiUrl: 'http://localhost:3000/api',
};
