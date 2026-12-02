# Lumen ? galer?a de im?genes

Galer?a CRUD sin inicio de sesi?n en Next.js 16.2.6, Tailwind CSS 4.3 y PostgreSQL. Las im?genes se guardan en Vercel Blob y los textos y URL en Supabase PostgreSQL.

## Requisitos

- Node.js 20.9 o posterior
- Proyecto de Supabase con PostgreSQL
- Proyecto de Vercel con un Blob Store

## Desarrollo local

1. Instala dependencias: `npm install`.
2. Copia `.env.example` a `.env.local` y configura `DATABASE_URL` y `BLOB_READ_WRITE_TOKEN`.
3. En Supabase, abre **SQL Editor**, ejecuta el contenido de [`supabase/migrations/0001_create_gallery_images.sql`](./supabase/migrations/0001_create_gallery_images.sql).
4. Inicia: `npm run dev`.

La URL de Supabase debe usar SSL (`sslmode=require`). El pooler transaccional (puerto `6543`) funciona bien con el driver incluido. La galer?a conserva el acceso privado del Blob Store y sirve las im?genes desde una ruta del servidor.

## Despliegue desde GitHub

1. Publica este proyecto en un repositorio GitHub.
2. En Vercel, importa el repositorio y deja el framework como **Next.js**.
3. Crea un Blob Store desde **Storage ? Create Database ? Blob** y conecta el store al proyecto. Vercel configura `BLOB_READ_WRITE_TOKEN`.
4. A?ade `DATABASE_URL` en **Settings ? Environment Variables** para Production, Preview y Development. Usa la cadena del pooler de Supabase y `?sslmode=require`.
5. Ejecuta la migraci?n SQL anterior en el proyecto Supabase de producci?n.
6. Despliega desde Vercel o al hacer push a la rama conectada.

No se necesitan secretos de GitHub Actions: Vercel compila y publica autom?ticamente al conectar el repositorio.

## Funcionalidad

- Crear, editar y eliminar im?genes con t?tulo y descripci?n.
- Carga local de archivos (JPG, PNG, WebP o GIF), con l?mite de 5 MB.
- B?squeda por t?tulo.
- Cuadr?cula de cuatro columnas en pantallas amplias, adaptable a m?vil.
- Modal, estados de carga y notificaciones toast.

## Acceso

Esta versi?n no tiene inicio de sesi?n. Cualquier visitante que pueda acceder al sitio tambi?n puede a?adir, editar y eliminar im?genes mediante la interfaz y la API. Despli?gala solo si aceptas ese acceso p?blico o a?ade autenticaci?n antes de publicar.
