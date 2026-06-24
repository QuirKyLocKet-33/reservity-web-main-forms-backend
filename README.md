# Reservity Web

Landing page estática (HTML/CSS/JS) con formulario de registro que envía email vía EmailJS.

## Desarrollo local

Opción simple:

```bash
python3 -m http.server 8000
```

Luego abre:

- http://localhost:8000

## Configuración EmailJS (formulario)

En el Dashboard de EmailJS:

1. Crea/selecciona el **Service**.
2. En **Email Templates**, edita tu template (ej. `template_8pt4pdo`).
3. En el template, define:
   - **To Email**: `{{to_email}}`
   - (Opcional) **Reply To**: `{{from_email}}`
4. Asegúrate de usar las variables en el contenido:
   - `{{from_name}}`, `{{from_email}}`, `{{subject}}`, `{{message}}`

> Nota: el código envía `to_email` con el correo que ingresa el usuario.

## Despliegue en Vercel

1. Sube este proyecto a GitHub.
2. En Vercel: **New Project** → importa el repo.
3. Framework preset: **Other**.
4. Build command: *(vacío)*
5. Output directory: *(vacío / raíz)*

El archivo `vercel.json` ya define el deploy como sitio estático.

### Allowed Domains (EmailJS)

Cuando estés en producción, agrega tu dominio real en EmailJS (Allowed Domains / Allowed Origins) para evitar bloqueos por origen.


### EMAILJS
Logica de correos actualizada recibe correos unicamente el dueño, se aplico cambios en la logica de adjuntar pdf en preguntas que lo manejaban

## Flujo OAuth de Facebook desde registro

Despues de enviar el formulario de registro, la web muestra un segundo paso para conectar Facebook y abrir la ventana de permisos.

El frontend solicita el link a:

- `/auth/meta/login?mode=json&user_id=<id_generado>`

Nuevo flujo de cierre OAuth:

1. Se abre Facebook en una ventana popup.
2. El frontend consulta `/auth/meta/integrations` hasta detectar la conexion activa.
3. El snapshot de integracion se envia a `reservity_agentic` (`POST /api/meta/oauth/capture`) para guardado en JSON por cliente.
4. Se redirige a `https://www.reservity.ai/` mostrando un cuadro destacado de proceso completado.

Configuracion del backend OAuth:

1. En local, por defecto usa `http://localhost:8000`.
2. En produccion, puedes definir una base custom antes de cargar [app.js](app.js):

```html
<script>
   window.RESERVITY_META_AUTH_BASE = 'https://tu-backend.com';
</script>
```

Alternativamente, agrega `data-meta-auth-base` al `body` en [index.html](index.html).

Configuraciones opcionales en frontend:

- `window.RESERVITY_AGENTIC_BASE` o `data-agentic-base` para indicar el backend de guardado JSON.
- `window.RESERVITY_OAUTH_SUCCESS_URL` o `data-oauth-success-url` para personalizar la URL de redireccion final.

### Backend de snapshots: reservity_agentic

Se incluye carpeta dedicada para persistir integraciones por cliente en JSON:

- [reservity_agentic](reservity_agentic)
- endpoint: `POST /api/meta/oauth/capture`
- almacenamiento: `reservity_agentic/storage/meta_oauth/<YYYY-MM>/<lead_user_id>/latest.json`

## Blog automation

Generacion automatica de articulos:

```bash
npm run blog:generate
```

Prueba sin efectos secundarios (no crea ni modifica posts):

```bash
npm run blog:generate:dry
```

Notas de operacion:

1. Si `OPENAI_API_KEY` no esta disponible, el bot usa un fallback local para generar contenido y no falla.
2. Para imagenes 100% deterministas, usa `BLOG_IMAGE_PROVIDER=local` en `.env.blogbot`.
3. En `DRY_RUN`, solo se escribira `automation/generated-topics.json` si `DRY_RUN_WRITE_METADATA=1`.