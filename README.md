# Vinteg

Plataforma para proveedor de ropa vintage al kilo y herramientas privadas para resellers. Vinteg no es un marketplace: los clientes compran a Vinteg y pueden gestionar su propio inventario y finanzas, pero no venden dentro de la plataforma.

## Estado
Primera base responsive y catálogo de demostración con filtros, vista de cuadrícula/lista, carrito multi-lote, cantidades por lote, tramos de precio independientes y previsualización del formulario de solicitud (sin envío real todavía). Todos los lotes, imágenes, precios, stocks y métricas son ficticios y están claramente identificados como datos de muestra. La integración con Supabase y el envío real de solicitudes siguen pendientes. Desarrollo en la rama `phase-1-foundation`. La interfaz actual es una maqueta inicial con datos ilustrativos; todavía no está conectada a Auth ni a datos reales.

## Stack
- React + TypeScript + Vite
- Supabase Auth, Postgres, Realtime y Storage
- GitHub Pages para frontend estático

## Decisiones de producto
Consulta [docs/PRODUCT_SPEC.md](docs/PRODUCT_SPEC.md) para el alcance aprobado: catálogo, carrito multi-lote, pedidos como solicitud sin pago online, inventario, finanzas, calculadoras, chat, notificaciones y panel administrativo.

## Desarrollo
```bash
npm install
npm run dev
npm run build
```

Copia `.env.example` a `.env.local` y configura únicamente la URL del proyecto Supabase y su clave publishable. Nunca incluyas una clave secreta o `service_role` en el frontend.

## Antes de producción
- Configurar Google OAuth y las URL de redirección.
- Revisar RLS y permisos de administrador.
- Confirmar políticas de privacidad, condiciones, devoluciones y logística.
- Sustituir todos los datos e imágenes de ejemplo por contenido real validado.
- Verificar la política de eliminación de imágenes del chat a las 72 horas.


## Supabase setup

The frontend reads these Vite variables at build time:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`

For local development, copy `.env.example` to `.env.local` and fill them with the Vinteg Supabase project's URL and publishable key. Never put a Supabase `service_role` key in frontend code or GitHub Pages.

The database migrations currently create:
- Public catalogue lots and per-lot price tiers.
- Guest order requests with server-side price calculation.
- Private reseller inventory, individual garments, financial transactions and monthly goals.
- Automatic inventory batch creation when an authenticated reseller's order becomes delivered.
- Order status history and a public image bucket for lot photos.

The four seeded catalogue entries are fictitious demo data (`is_demo = true`). Replace or deactivate them before using the catalogue for real sales.

## GitHub Pages

The deployment workflow is ready, but GitHub Pages must first be enabled for this repository:
1. Open Settings → Pages.
2. Set the build and deployment source to GitHub Actions.
3. Add repository Actions variables/secrets named `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` (the publishable key is designed for browser use; never use the service-role key).
4. Re-run the “Deploy Vinteg to GitHub Pages” workflow.

Until those settings are completed, the build can pass but the Pages deployment will return 404.

## Current limitations

- Authentication screens and Google provider configuration are not yet wired into the interface.
- Admin lot/order management, chat attachments and the 72-hour chat-photo cleanup are still pending.
- Guest order requests are stored, but guest order lookup and email notifications are not yet implemented.
- Orders created while signed in can be linked to that account; guest orders cannot yet auto-create a private reseller inventory batch.
- No online payments are enabled. Shipping is entered manually by the Vinteg administrator.
