# Formulario general de onboarding (Reservity)

## Contexto

`reservity-web` tenía un formulario de onboarding por cada cliente (PokeBurrito, El Lindero, AdFocus...). Se redujeron a uno solo (`form/quiz/index.html`, hoy todavía con contenido específico de PokeBurrito). Este documento define el reemplazo: un único formulario general que se adapta según el tipo de negocio del cliente, basado en `Cuestionario_Onboarding_IA_simple.pdf`.

## Objetivo

Un formulario que cualquier cliente nuevo pueda llenar para entrenar su IA personalizada, sin tocar código por cliente. Las preguntas se ajustan automáticamente según si el negocio es un restaurante, un hotel/hospedaje, o un negocio basado en citas/servicios (spa, consultorio, taller, salón, etc.).

## Archivo afectado

`form/quiz/index.html` — reemplazo completo del contenido específico de PokeBurrito (branding, `EMAIL_CONFIG`, `SECTIONS`, `QUESTIONS`). Se mantiene el resto de la infraestructura ya probada: render dinámico de preguntas, barra de progreso, `localStorage`, generación de PDF con jsPDF, envío con EmailJS.

## Flujo de pantallas

1. **Overlay — Selector de tipo de negocio** (genérico, sin logo de colaboración):
   - 3 tarjetas: **Restaurante**, **Hotel u Hospedaje**, **Servicios y Citas** (subtítulo: "spas, consultorios, salones, talleres y otros negocios basados en citas").
   - Al confirmar, se guarda `businessType` (`'restaurante' | 'hotel' | 'servicios'`). No se piden datos adicionales en este overlay: si elige "Servicios y Citas", la primera pregunta específica del formulario (`s1`, ver más abajo) ya cubre qué tipo de servicio ofrece, manteniendo todas las respuestas dentro del mismo flujo de preguntas (y por lo tanto en `buildResumen()`/PDF sin casos especiales).
2. **Overlay — Antes de comenzar** (genérico, sin logos de cliente): mismo formato de 3 bullets (inteligencia a medida / tiempo estimado / información segura) que ya existe, sin mención a PokeBurrito.
3. **Formulario dinámico:**
   - Sección común (igual para los 3 tipos).
   - Sección específica según `businessType`.
4. **Envío:** EmailJS + PDF, con `EMAIL_CONFIG.projectName = 'Reservity Onboarding'`. El nombre del negocio en el asunto/resumen sale de la respuesta `c1` ("Nombre de tu negocio o marca"), no de una constante hardcodeada. Se mantienen `publicKey`, `serviceId`, `ownerTemplateId`, `ownerEmail` ya configurados (mismo equipo de Reservity recibe todos los formularios, sin importar el cliente).

## Modelo de datos

```js
const BUSINESS_TYPES = {
  restaurante: { label: 'Restaurante', ... },
  hotel:       { label: 'Hotel u Hospedaje', ... },
  servicios:   { label: 'Servicios y Citas', ... },
};

COMMON_SECTIONS / COMMON_QUESTIONS        // ids con prefijo c
SPECIFIC_SECTIONS.restaurante / SPECIFIC_QUESTIONS.restaurante   // ids con prefijo r
SPECIFIC_SECTIONS.hotel       / SPECIFIC_QUESTIONS.hotel         // ids con prefijo h
SPECIFIC_SECTIONS.servicios   / SPECIFIC_QUESTIONS.servicios     // ids con prefijo s

// en runtime, tras elegir tipo:
SECTIONS  = COMMON_SECTIONS.concat(SPECIFIC_SECTIONS[businessType]);
QUESTIONS = COMMON_QUESTIONS.concat(SPECIFIC_QUESTIONS[businessType]);
```

`localStorage` guarda `businessType` (y `serviceLabel` si aplica) junto con las respuestas, para reconstruir `SECTIONS`/`QUESTIONS` correctamente si el usuario recarga a mitad del formulario.

El resto de la lógica existente (render, navegación, progreso, `buildResumen()`, `generatePDF()`) sigue funcionando sin cambios porque ya itera genéricamente sobre `SECTIONS`/`QUESTIONS`.

La utilidad de "lista de links" (hoy hardcodeada solo para `q60`, el menú) se generaliza a un `Set` de ids reusable: aplica a redes sociales (común), menú (restaurante), galería de fotos (hotel) y portafolio/catálogo (servicios).

## Preguntas — Sección común (todas las secciones empiezan en id `c1`)

**1. Identidad y Contacto**
- `c1` Nombre de tu negocio o marca — text
- `c2` Dirección completa (calle, número, colonia, ciudad, CP) — textarea
- `c3` Referencias para llegar — text
- `c4` Link de Google Maps de la ubicación — text
- `c5` Teléfono principal de contacto — text
- `c6` Número de WhatsApp para clientes — text
- `c7` ¿El WhatsApp recibe mensajes, llamadas, o ambos? — select [Mensajes y llamadas, Solo mensajes, Solo llamadas]
- `c8` Links de redes sociales oficiales — link-list
- `c9` ¿Cuentas con más de una sucursal? — select [No, solo una sucursal / Sí, tenemos varias]
- `c10` Si tienes varias sucursales, lístalas con su dirección completa — textarea

**2. Operación Básica**
- `c11` Horarios de atención por día — schedule (Lunes–Domingo)
- `c12` ¿Existen horarios especiales en festivos o temporada alta? — textarea
- `c13` Métodos de pago aceptados — text

**3. Reservas y Citas**
- `c14` ¿Cómo se le confirma la reserva/cita al cliente? — select [WhatsApp, Correo, Llamada, Confirmación automática en el momento]
- `c15` ¿Se envían recordatorios antes de la reserva/cita? ¿Con cuánto tiempo de anticipación? — text
- `c16` ¿Se requiere algún anticipo para confirmar? — select [No, Sí siempre, Solo en algunos casos]

**4. Configuración del Agente de IA**
- `c17` ¿Qué nombre quieres para la IA de tu negocio? — text
- `c18` ¿Cómo debe comportarse? (tono, formalidad, personalidad) — textarea
- `c19` ¿La IA puede confirmar reservas/citas directamente o requiere validación humana? — select [Puede confirmar directamente, Requiere validación humana, Depende del caso]
- `c20` Datos obligatorios que la IA debe pedir para generar una reserva/cita — textarea
- `c21` Reglas de oro: ¿qué cosas NUNCA debe decir o inventar la IA? — textarea
- `c22` ¿Qué idiomas debe dominar la IA? — text
- `c23` ¿A quién debe escalar la IA cuando no pueda resolver algo? (nombre/rol/contacto) — text
- `c24` ¿En qué horario hay un humano disponible para ese escalamiento? — text

**5. FAQs y Objeciones**
- `c25` Escribe 5 a 10 preguntas frecuentes de tus clientes con su respuesta ideal — textarea
- `c26` Objeciones comunes de tus clientes y cómo debe responderlas la IA — textarea
- `c27` Errores comunes de los clientes y datos que deben manejarse con cuidado — textarea
- `c28` ¿Algo más que la IA deba saber sobre tu negocio en general? — textarea

## Preguntas — Específicas: Restaurante (prefijo `r`)

**Flujo y Capacidad**
- `r1` Hora límite para ordenar en cocina — text
- `r2` Última hora para aceptar clientes sin reserva (walk-ins) — text
- `r3` Última hora para aceptar reservas — text
- `r4` ¿Aceptan reservas fuera de horario bajo alguna condición? — textarea
- `r5` Anticipación máxima para reservar — text
- `r6` Anticipación mínima para reservar (¿se permiten reservas el mismo día?) — text
- `r7` Capacidad total del restaurante (personas) — text
- `r8` Número máximo de personas por mesa sin unir mesas — text
- `r9` ¿Se pueden unir mesas? Número máximo de personas en un grupo unido — textarea
- `r10` ¿Cuentan con diferentes áreas (interior, terraza, barra...)? Descríbelas — textarea
- `r11` ¿El cliente puede elegir el área o depende de disponibilidad? — select [El cliente puede elegir, Depende de disponibilidad, Puede solicitar preferencia]

**Políticas de Reserva**
- `r12` Tolerancia en minutos para llegada tardía — text
- `r13` ¿Qué sucede si el cliente llega tarde más del tiempo de tolerancia? — textarea
- `r14` ¿Qué sucede si no se presenta (no-show)? — textarea
- `r15` Políticas de modificación de reservas (tiempos y condiciones) — textarea
- `r16` Políticas de cancelación (tiempos y penalizaciones) — textarea
- `r17` Detalle del anticipo: monto, forma de pago y cuándo se solicita — textarea
- `r18` ¿Los grupos grandes requieren algún proceso especial? — textarea
- `r19` ¿Cómo se maneja la sobreventa o las listas de espera cuando está lleno? — textarea

**Experiencia Gastronómica**
- `r20` Tipo de comida — text
- `r21` Rango de precio promedio por comensal — text
- `r22` Lista de los 5 platillos o bebidas más representativos — textarea
- `r23` ¿Tienen opciones vegetarianas, veganas o sin gluten? Especifica — textarea
- `r24` Link(s) del menú — link-list
- `r25` ¿Aceptan niños? ¿Alguna restricción? — textarea
- `r26` ¿Es pet friendly? — select [Sí en todas las áreas, Solo en ciertas áreas, No]
- `r27` Código de vestimenta (si aplica) — text
- `r28` ¿Ofrecen servicio a domicilio o pick-up? ¿Qué debe responder la IA si lo piden? — textarea
- `r29` Objeciones comunes específicas de tu restaurante y cómo responderlas — textarea
- `r30` Errores comunes al reservar (alergias, datos sensibles, etc.) — textarea
- `r31` ¿Algo más que debamos saber sobre la operación de tu restaurante? — textarea

## Preguntas — Específicas: Hotel u Hospedaje (prefijo `h`)

**Control de Inventario y Estancias**
- `h1` Tipos de habitaciones/propiedades disponibles y capacidad máxima de cada una — textarea
- `h2` Horario de Check-in — text
- `h3` Horario de Check-out — text
- `h4` ¿Ofrecen early check-in o late check-out? ¿Con qué condiciones? — textarea
- `h5` Anticipación máxima y mínima requerida para reservar — text
- `h6` ¿Existe una estancia mínima de noches? ¿Cuál? — text
- `h7` ¿Las tarifas cambian según temporada, días o festivos? Detalla — textarea

**Políticas de Reserva y Pagos**
- `h8` ¿Se requiere anticipo, depósito en garantía o pago total para confirmar? — textarea
- `h9` Políticas de cancelación (tiempos y penalizaciones) — textarea
- `h10` Políticas de modificación de fechas — textarea
- `h11` ¿Qué sucede si el huésped no se presenta el día del check-in (no-show)? — textarea
- `h12` ¿Cómo gestionan el sobrecupo o solicitudes cuando no hay disponibilidad? — textarea

**Servicios, Normativas y Objeciones**
- `h13` ¿Qué servicios adicionales ofrecen para promover (upselling)? — textarea
- `h14` Políticas internas: ¿aceptan niños, mascotas o eventos? — textarea
- `h15` ¿Emiten factura? ¿Qué se necesita para facturar? — text
- `h16` ¿Cuentan con estacionamiento y/o amenidades (alberca, gimnasio, wifi, etc.)? — textarea
- `h17` ¿Qué incluye exactamente la tarifa estándar de hospedaje? — textarea
- `h18` Links a galería de fotos, videos o reglamento interno — link-list
- `h19` ¿Qué hacer si solicitan tarifas mensuales, grupales o convenios? — textarea
- `h20` Objeciones comunes de los huéspedes y respuestas ideales — textarea
- `h21` Errores frecuentes al reservar y datos sensibles a cuidar — textarea
- `h22` ¿Algo más que la IA deba saber sobre la operación del hotel? — textarea

## Preguntas — Específicas: Servicios y Citas (prefijo `s`)

**Dinámica de la Agenda y Recursos**
- `s1` ¿Qué tipo de servicio ofreces? (ej. spa y masajes, consultorio dental, taller mecánico, salón de belleza) — text
- `s2` ¿Tus servicios dependen de personal específico, de un espacio/activo, o de ambos? — select [Personal específico, Espacio/activo específico, Ambos]
- `s3` Lista de servicios principales, duración estimada y precio de cada uno — textarea
- `s4` Anticipación máxima y mínima aceptada para agendar una cita — text
- `s5` ¿Se pueden agendar múltiples servicios en una misma cita? ¿Cómo afecta el tiempo total? — textarea

**Control de Asistencia y Pagos**
- `s6` ¿Se requiere pago anticipado, abono o validación para asegurar la cita? — textarea
- `s7` Tiempo de tolerancia para llegar a la cita — text
- `s8` ¿Qué sucede si llega tarde más del tiempo de tolerancia? — textarea
- `s9` Políticas para cancelar o reagendar (tiempos límite y penalizaciones) — textarea
- `s10` ¿Qué acciones se toman ante una inasistencia total sin aviso (no-show)? — textarea

**Logística, Infraestructura y Atención**
- `s11` ¿Cómo manejan citas urgentes o sobrecupos si la agenda está llena? — textarea
- `s12` Indicaciones o requisitos previos que debe cumplir el cliente antes de la cita — textarea
- `s13` ¿Cuentan con estacionamiento, sala de espera u otras facilidades? — textarea
- `s14` Políticas de acompañantes (niños, mascotas, extras) — textarea
- `s15` Links a catálogo, portafolio o fotos de tus servicios — link-list
- `s16` ¿Qué responder si solicitan servicio a domicilio o cotización para eventos especiales? — textarea
- `s17` Objeciones más comunes en tu sector y cómo resolverlas — textarea
- `s18` Errores frecuentes al agendar y datos críticos a resguardar — textarea
- `s19` ¿Alguna otra particularidad sobre tu agenda o servicios que la IA deba dominar? — textarea

## Fuera de alcance (esta iteración)

- Diseño visual nuevo: se mantiene el CSS/branding ya existente del archivo (genérico, sin logos de cliente), sin rediseño. El rediseño se hace en una iteración posterior, como pidió el usuario ("primero el HTML crudo").
- Subida de archivos (logos, PDFs de menú, fotos): se sigue resolviendo por correo aparte, igual que hoy.
- Internacionalización: el formulario queda en español únicamente, igual que el original.
