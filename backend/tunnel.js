const path = require('path');

require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const ngrok = require('@ngrok/ngrok');
const { upsertDotEnvValue, syncFrontendEnv } = require('./utils/frontendEnv');

const PORT = Number(process.env.PORT) || 3000;
const AUTHTOKEN = (process.env.NGROK_AUTHTOKEN || '').trim();

let listener = null;

async function startTunnel() {
  if (!AUTHTOKEN || AUTHTOKEN === 'tu_token_aqui') {
    console.warn('\n⚠️  No se encontró un NGROK_AUTHTOKEN válido en .env.');
    console.warn('   1. Crea una cuenta gratuita en https://dashboard.ngrok.com/signup');
    console.warn('   2. Copia tu authtoken en https://dashboard.ngrok.com/get-started/your-authtoken');
    console.warn('   3. Pégalo en .env como NGROK_AUTHTOKEN=tu_token (ver .env.example)\n');
  }

  try {
    listener = await ngrok.forward({
      addr: PORT,
      authtoken: AUTHTOKEN || undefined,
    });

    const url = listener.url();
    console.log('\n✅ Túnel ngrok activo');
    console.log(`   URL pública: ${url}`);
    console.log(`   Reenvía a:   http://localhost:${PORT}`);

    try {
      upsertDotEnvValue('API_URL', url);
      syncFrontendEnv(url);
      console.log('🔄 .env y form/quiz/env.js actualizados automáticamente con la nueva URL.\n');
    } catch (syncErr) {
      console.warn('⚠️  No se pudo actualizar .env / env.js automáticamente:', syncErr.message);
      console.warn(`   Copia manualmente esta URL en API_URL dentro de .env: ${url}\n`);
    }
  } catch (err) {
    console.error('\n❌ No se pudo iniciar el túnel de ngrok:', err.message || err);
    console.error(`   Verifica tu NGROK_AUTHTOKEN en .env y que el puerto ${PORT} esté disponible (server.js corriendo).\n`);
    process.exitCode = 1;
  }
}

startTunnel();

async function shutdown() {
  console.log('\n🛑 Cerrando túnel ngrok...');
  try {
    if (listener) await listener.close();
    await ngrok.kill();
  } catch (err) {
    console.warn('Aviso al cerrar ngrok:', err.message || err);
  }
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
