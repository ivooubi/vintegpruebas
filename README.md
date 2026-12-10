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
