

# Guía avanzada de trabajo para el módulo Panel

## Objetivo
Habilitar todas las funciones del panel que actualmente son solo visuales, excluyendo cualquier integración o funcionalidad relacionada con WhatsApp, Instagram y Messenger.

## Alcance y restricciones
- Implementar la lógica real para cada función visual del panel (dashboard, actividad, métricas, navegación, etc.).
- No modificar ni agregar nada relacionado con WhatsApp, Instagram o Messenger (ni en la interfaz ni en la lógica).
- Cualquier propuesta de nueva funcionalidad o cambio estructural debe presentarse en la Daily para su evaluación.

## Detalle de funciones a activar
1. **Dashboard y métricas**
	- Conectar las tarjetas de métricas (chats activos, reservas, clientes, conversión) a los endpoints reales utilizando `crmService.getMetrics()` y `crmService.getConversations()`.
	- Garantizar la actualización en tiempo real de los datos mediante eventEmitter y polling.

2. **Actividad reciente**
	- Sustituir los datos estáticos por eventos reales (nuevas reservas, mensajes, etc.) provenientes de la API o sockets/eventEmitter.
	- Mostrar información relevante: usuario, hora y tipo de evento.

3. **Rendimiento del bot**
	- Obtener métricas reales de disponibilidad, satisfacción y resolución desde la API si existen endpoints; en caso contrario, dejarlo documentado como pendiente para propuesta.

4. **Modo Noche**
	- Asegurar que los botones de navegación y bloques de información cambien correctamente de modo, manteniendo una estética adecuada.
	- Corregir problemas de visibilidad de texto entre modo día y modo noche (colores, contraste, etc.).

5. **Notificaciones y urgencias**
	- Conectar el contador de notificaciones y urgencias a eventos reales (por ejemplo, nuevos mensajes o alertas de soporte urgente).

6. **Respuestas rápidas y navegación**
	- Al hacer clic en una notificación de mensaje, redirigir al usuario directamente a ese mensaje dentro del panel de chats.

7. **Exclusión de canales externos**
	- Omitir toda lógica, interfaz y métricas relacionadas con WhatsApp, Instagram y Messenger. Si existen referencias, comentarlas y dejar un TODO para revisión futura.

## Buenas prácticas y recomendaciones
- Mantener la independencia del módulo, evitando dependencias directas con otros módulos.
- Utilizar únicamente servicios y componentes compartidos de la carpeta `shared` cuando sea necesario.
- Seguir buenas prácticas de React: uso de hooks, manejo de estado y efectos, y separación clara entre lógica y presentación.
- Documentar en el código cada integración o cambio relevante.
- Si alguna función requiere cambios en la API, dejar constancia en este documento y notificar al equipo de backend.

