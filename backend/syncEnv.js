const path = require('path');

require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const { syncFrontendEnv, FRONTEND_ENV_PATH } = require('./utils/frontendEnv');

const apiUrl = (process.env.API_URL || 'http://localhost:3000').trim();

syncFrontendEnv(apiUrl);
console.log(`✅ ${FRONTEND_ENV_PATH} actualizado con API_URL=${apiUrl}`);
