const path = require('path');

require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const express = require('express');
const cors = require('cors');
const multer = require('multer');

const formSubmitRouter = require('./routes/formSubmit');

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/health', (req, res) => {
  res.json({ ok: true, service: 'reservity-form-backend' });
});

app.use('/api/submit-form', formSubmitRouter);

// 404 — cualquier ruta no reconocida
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: `Ruta no encontrada: ${req.method} ${req.originalUrl}`,
  });
});

// Manejador de errores centralizado (incluye errores de Multer: tamaño,
// número de archivos, etc.)
app.use((err, req, res, next) => { // eslint-disable-line no-unused-vars
  if (err instanceof multer.MulterError) {
    console.error('[server] Error de Multer al subir archivos:', err.message);
    return res.status(400).json({
      success: false,
      error: `Error al subir los archivos adjuntos: ${err.message}`,
    });
  }

  console.error('[server] Error no controlado:', err);
  res.status(err.status || 500).json({
    success: false,
    error: 'Ocurrió un error inesperado en el servidor.',
  });
});

app.listen(PORT, () => {
  console.log('\n🚀 Backend Reservity escuchando en http://localhost:' + PORT);
  console.log('   Endpoint de formularios: POST http://localhost:' + PORT + '/api/submit-form');
  console.log('   Salud:                   GET  http://localhost:' + PORT + '/health\n');
});
