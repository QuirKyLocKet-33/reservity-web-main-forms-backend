const fs = require('fs');
const path = require('path');

// El frontend (form/quiz/index.html) es HTML/JS plano sin bundler, así que no
// existe un equivalente real a REACT_APP_API_URL inyectado en build time.
// Este módulo es el puente: lee/escribe la raíz del .env y regenera
// form/quiz/env.js (un global `window.RESERVITY_FORM_API_BASE`), siguiendo el
// mismo patrón que ya usa este repo en app.js (window.RESERVITY_META_AUTH_BASE).
const ROOT_DIR = path.join(__dirname, '..', '..');
const ENV_PATH = path.join(ROOT_DIR, '.env');
const FRONTEND_ENV_PATH = path.join(ROOT_DIR, 'form', 'quiz', 'env.js');

function upsertDotEnvValue(key, value) {
  let lines = [];
  if (fs.existsSync(ENV_PATH)) {
    lines = fs.readFileSync(ENV_PATH, 'utf8').split('\n');
  }

  let found = false;
  const updatedLines = lines.map((line) => {
    if (line.trim().startsWith(`${key}=`)) {
      found = true;
      return `${key}=${value}`;
    }
    return line;
  });

  if (!found) updatedLines.push(`${key}=${value}`);

  const content = updatedLines.join('\n').replace(/\n{3,}/g, '\n\n');
  fs.writeFileSync(ENV_PATH, content.endsWith('\n') ? content : `${content}\n`);
}

function syncFrontendEnv(apiUrl) {
  const content = `// Generado automáticamente desde .env (API_URL) — no editar a mano.
// Se regenera cada vez que corres "npm run dev:tunnel" o "npm run sync-env"
// dentro de backend/. Si necesitas un valor distinto temporalmente, usa el
// atributo data-form-api-base="https://..." en el <body> de index.html.
window.RESERVITY_FORM_API_BASE = ${JSON.stringify(apiUrl)};
`;
  fs.mkdirSync(path.dirname(FRONTEND_ENV_PATH), { recursive: true });
  fs.writeFileSync(FRONTEND_ENV_PATH, content);
}

module.exports = {
  ENV_PATH,
  FRONTEND_ENV_PATH,
  upsertDotEnvValue,
  syncFrontendEnv,
};
