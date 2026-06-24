const express = require('express');
const multer = require('multer');

const generatePdf = require('../utils/generatePdf');
const fileManager = require('../utils/fileManager');

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 25 * 1024 * 1024, // 25 MB por archivo
    files: 30,
  },
});

router.post('/', upload.any(), async (req, res) => {
  // ── 1. Parsear las respuestas que mandó el formulario ────────────────
  let respuestas;
  try {
    respuestas = req.body.respuestas ? JSON.parse(req.body.respuestas) : [];
    if (!Array.isArray(respuestas)) throw new Error('"respuestas" debe ser un arreglo JSON.');
  } catch (parseErr) {
    console.error('[formSubmit] Error parseando "respuestas":', parseErr.message);
    return res.status(400).json({
      success: false,
      error: 'El campo "respuestas" no es un JSON válido.',
    });
  }

  if (!respuestas.length) {
    console.error('[formSubmit] Envío rechazado: no llegaron respuestas.');
    return res.status(400).json({
      success: false,
      error: 'El formulario no contiene respuestas.',
    });
  }

  // ── 2. Nombre de la empresa = respuesta de la PRIMERA pregunta ───────
  const primeraRespuesta = respuestas[0] && respuestas[0].answer;
  const nombreEmpresaCrudo = (primeraRespuesta || req.body.empresa || '').toString().trim();

  let dirPath;
  let folderName;
  let isVersioned;
  try {
    const resolved = fileManager.resolveSubmissionDir(nombreEmpresaCrudo);
    dirPath = resolved.dirPath;
    folderName = resolved.folderName;
    isVersioned = resolved.isVersioned;
  } catch (dirErr) {
    console.error('[formSubmit] Error resolviendo la carpeta de destino:', dirErr);
    return res.status(500).json({
      success: false,
      error: 'No se pudo determinar la carpeta de destino para guardar el formulario.',
    });
  }

  // ── 3. Generar el PDF profesional con preguntas y respuestas ─────────
  let pdfBuffer;
  try {
    pdfBuffer = await generatePdf({
      companyName: nombreEmpresaCrudo || 'Empresa sin nombre',
      businessType: req.body.tipo_negocio || '',
      submittedAt: new Date(),
      respuestas,
    });
  } catch (pdfErr) {
    console.error('[formSubmit] Error generando el PDF:', pdfErr);
    return res.status(500).json({
      success: false,
      error: 'No se pudo generar el PDF del formulario.',
    });
  }

  // ── 4. Crear la carpeta y guardar el PDF + archivos adjuntos ─────────
  let archivosGuardados;
  try {
    fileManager.ensureDir(dirPath);
    fileManager.savePdf(dirPath, pdfBuffer);
    archivosGuardados = fileManager.saveUploadedFiles(dirPath, req.files);
  } catch (saveErr) {
    console.error('[formSubmit] Error guardando el PDF o los archivos adjuntos:', saveErr);
    return res.status(500).json({
      success: false,
      error: 'No se pudo guardar el PDF o los archivos adjuntos en el servidor.',
    });
  }

  const displayPath = `output/${folderName}`;
  console.log(
    `[formSubmit] ✅ Formulario de "${nombreEmpresaCrudo || 'sin nombre'}" guardado en backend/${displayPath} ` +
      `(PDF + ${archivosGuardados.length} archivo(s) adjunto(s))`,
  );

  return res.status(200).json({
    success: true,
    message: 'Formulario recibido y guardado correctamente en el servidor.',
    empresa: nombreEmpresaCrudo || 'Empresa sin nombre',
    path: displayPath,
    versioned: isVersioned,
    pdf: `${displayPath}/formulario_respondido.pdf`,
    archivosGuardados,
  });
});

module.exports = router;
