# Once Nombres — Portal Oficial y Cabina de Capítulos (Next.js + Vercel)

Portal web full-stack para **Once Nombres** (Temporada 1: *Palabra de Hombre*), la primera radionovela miteca desde Asunción Mita, Jutiapa, Guatemala.

## Características
- **Portal público (`/`)**: limpio, sin enlaces visibles a administración. Incluye reloj en vivo de Guatemala (5:00 PM UTC-6), **Reproductor del Capítulo Actual**, cartelera de temporadas, archivo de capítulos publicados, galería de estampas mitecas (puente colgante de Tamasulapa, Municipalidad, campo miteco y Volcán Suchitán) y botones directos al Canal Oficial de WhatsApp.
- **Cabina administrativa oculta (`/admin`)**: protegida con PIN y cookie HTTP-only firmada. Permite registrar cada capítulo pegando la **URL directa del archivo de audio** alojado en tu servidor externo (Cloudflare R2, S3, cPanel, Archive.org, etc.), con vista previa de audio, detección automática de duración, publicación instantánea y copiado de texto promocional para WhatsApp.

## Despliegue rápido en Vercel
1. Sube esta carpeta a GitHub e impórtala en [Vercel](https://vercel.com).
2. Conecta una base de datos **Neon Postgres** (`DATABASE_URL`). Ya no necesitas Vercel Blob.
3. En **Settings → Environment Variables**, agrega:
   - `ADMIN_PIN` = el PIN numérico que prefieras (por defecto `1937`).
   - `SESSION_SECRET` = cualquier cadena larga aleatoria (mínimo 32 caracteres).
4. Sincroniza el esquema de Prisma una sola vez:
   ```bash
   npm install
   npx prisma db push
   ```
5. Abre `https://tu-dominio.vercel.app/` para el portal público y `https://tu-dominio.vercel.app/admin` para registrar los capítulos con su URL externa.
