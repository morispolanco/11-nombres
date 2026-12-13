# Los Once Nombres — Portal Oficial e Índice de Capítulos (Next.js + Vercel)

Portal web para **Los Once Nombres** (Temporada 1: *Palabra de Hombre*), la primera radionovela miteca desde Asunción Mita, Jutiapa, Guatemala.

## Qué incluye
- **Portal público (`/`)**: póster oficial de *Los Once Nombres*, reloj en vivo de Guatemala (5:00 PM UTC-6), **Índice de capítulos comentados** (sin reproducción ni subida de audios en la web), temporadas, estampas mitecas y enlaces directos al Canal Oficial de WhatsApp. Sin enlaces visibles a administración.
- **Página administrativa oculta (`/admin`)**: protegida con PIN (`ADMIN_PIN`, por defecto `1937`). Permite crear, programar (liberación automática a las 5:00 PM hora de Guatemala), publicar, editar y eliminar comentarios de capítulos, y copiar el texto listo para WhatsApp.
- **Autocreación de tablas**: al conectar `DATABASE_URL` (Neon Postgres), las tablas `Episode` y `SiteSetting` se crean automáticamente en la primera petición si aún no existen.

## Despliegue en Vercel
1. Reemplaza los archivos de tu repositorio en GitHub con el contenido de esta carpeta (elimina `src/app/api/blob` si aún existía) y haz `git push`.
2. En **Vercel → Settings → Environment Variables**, verifica que existan `DATABASE_URL` (tu cadena de Neon Postgres), `ADMIN_PIN` (ej. `1937`) y `SESSION_SECRET`.
3. Haz **Redeploy** en Vercel y entra a `/admin` para registrar tus capítulos comentados.
