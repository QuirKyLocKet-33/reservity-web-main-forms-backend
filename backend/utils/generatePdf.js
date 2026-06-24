const PDFDocument = require('pdfkit');

const COLORS = {
  primary: '#4338ca',
  textDark: '#1f2937',
  textMuted: '#6b7280',
  line: '#e5e7eb',
};

function formatDate(date) {
  return date.toLocaleString('es-MX', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatAnswer(answer) {
  if (answer === null || answer === undefined || answer === '') return '(Sin respuesta)';
  if (Array.isArray(answer)) return answer.length ? answer.join(', ') : '(Sin respuesta)';
  if (typeof answer === 'object') {
    const entries = Object.entries(answer).map(([k, v]) => `${k}: ${v}`);
    return entries.length ? entries.join('\n') : '(Sin respuesta)';
  }
  return String(answer);
}

function groupBySection(respuestas) {
  const groups = [];
  const indexBySection = new Map();

  respuestas.forEach((item) => {
    const sectionName = (item && item.section) || 'General';
    if (!indexBySection.has(sectionName)) {
      indexBySection.set(sectionName, groups.length);
      groups.push({ section: sectionName, items: [] });
    }
    groups[indexBySection.get(sectionName)].items.push(item);
  });

  return groups;
}

function ensureSpace(doc, neededHeight) {
  const bottom = doc.page.height - doc.page.margins.bottom;
  if (doc.y + neededHeight > bottom) {
    doc.addPage();
  }
}

function drawDivider(doc, color = COLORS.line, lineWidth = 0.7) {
  doc
    .strokeColor(color)
    .lineWidth(lineWidth)
    .moveTo(doc.page.margins.left, doc.y)
    .lineTo(doc.page.width - doc.page.margins.right, doc.y)
    .stroke();
}

/**
 * Genera un PDF profesional con el título, la fecha/hora de envío y todas
 * las preguntas con sus respuestas, agrupadas por sección.
 *
 * @param {{companyName: string, businessType?: string, submittedAt: Date, respuestas: Array<{section?: string, question: string, answer: any}>}} data
 * @returns {Promise<Buffer>}
 */
function generatePdf({ companyName, businessType, submittedAt, respuestas }) {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ size: 'A4', margin: 50, bufferPages: true });
      const chunks = [];
      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      const pageWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;

      doc
        .fillColor(COLORS.primary)
        .font('Helvetica-Bold')
        .fontSize(20)
        .text('Formulario de Configuración — Reservity', { width: pageWidth });

      doc.moveDown(0.4);
      doc
        .fillColor(COLORS.textDark)
        .font('Helvetica-Bold')
        .fontSize(14)
        .text(companyName || 'Empresa sin nombre', { width: pageWidth });

      if (businessType) {
        doc.moveDown(0.15);
        doc
          .fillColor(COLORS.textMuted)
          .font('Helvetica')
          .fontSize(10)
          .text(`Tipo de negocio: ${businessType}`, { width: pageWidth });
      }

      doc.moveDown(0.15);
      doc
        .fillColor(COLORS.textMuted)
        .font('Helvetica')
        .fontSize(10)
        .text(`Fecha y hora de envío: ${formatDate(submittedAt)}`, { width: pageWidth });

      doc.moveDown(0.7);
      doc.strokeColor(COLORS.primary).lineWidth(1.4);
      drawDivider(doc, COLORS.primary, 1.4);
      doc.moveDown(0.9);

      const sections = groupBySection(respuestas || []);

      sections.forEach((group) => {
        ensureSpace(doc, 45);

        doc
          .fillColor(COLORS.primary)
          .font('Helvetica-Bold')
          .fontSize(12)
          .text(group.section.toUpperCase(), { width: pageWidth });

        doc.moveDown(0.12);
        drawDivider(doc, COLORS.line, 0.7);
        doc.moveDown(0.5);

        group.items.forEach((item) => {
          const questionText = (item && item.question) || '(Pregunta sin título)';
          const answerText = formatAnswer(item && item.answer);

          ensureSpace(doc, 32);

          doc
            .fillColor(COLORS.textMuted)
            .font('Helvetica-Bold')
            .fontSize(10)
            .text(questionText, { width: pageWidth });

          doc.moveDown(0.12);
          doc
            .fillColor(COLORS.textDark)
            .font('Helvetica')
            .fontSize(10.5)
            .text(answerText, { width: pageWidth });

          doc.moveDown(0.65);
        });

        doc.moveDown(0.25);
      });

      // Numera todas las páginas al final (bufferPages permite recorrerlas).
      // Nota: hay que poner margins.bottom en 0 mientras se escribe el footer
      // o PDFKit interpreta que el texto no entra en la página (por estar
      // bajo el margen inferior) y agrega una página extra en blanco.
      const pageRange = doc.bufferedPageRange();
      const bottomMargin = doc.page.margins.bottom;
      for (let i = pageRange.start; i < pageRange.start + pageRange.count; i += 1) {
        doc.switchToPage(i);
        doc.page.margins.bottom = 0;
        doc
          .fillColor(COLORS.textMuted)
          .font('Helvetica')
          .fontSize(8)
          .text(
            `Reservity — Formulario de Onboarding · Página ${i + 1} de ${pageRange.count}`,
            doc.page.margins.left,
            doc.page.height - bottomMargin + 18,
            { width: pageWidth, align: 'center' },
          );
        doc.page.margins.bottom = bottomMargin;
      }

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}

module.exports = generatePdf;
