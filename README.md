# Vinteg

Plataforma de proveedor de ropa vintage al kilo con espacio privado para resellers. **No es un marketplace**: los clientes compran a Vinteg y pueden registrar su propio inventario, ventas y gastos, pero no pueden vender dentro de la plataforma.

## Estado actual

- Interfaz responsive para escritorio y móvil, con barra lateral en escritorio y navegación adaptada a móvil.
- Catálogo conectado a Supabase y con lotes de demostración claramente identificados.
- Filtros, vista de tarjetas/tabla, carrito multi-lote y precios por tramos independientes para cada lote.
- Pedidos conectados a Supabase: cada reseller autenticado consulta sus pedidos y el estado de cada lote.
- Inventario conectado a Supabase: al marcar un pedido como entregado, el trigger existente crea el lote recibido; el reseller puede añadir prendas individuales, asociarlas a un lote, guardar coste y precio previsto y actualizar su estado.
- Los pedidos y el inventario son privados por usuario mediante RLS. Se retiraron todos los permisos de `anon` sobre pedidos, líneas de pedido y tablas de inventario.
- Seis calculadoras disponibles en el espacio reseller.
- Solicitudes de compra reales temporalmente desactivadas hasta completar la protección contra abuso y revisar el flujo de privacidad.
- No hay pagos online.
- Chat privado conectado a Supabase: acceso obligatorio con email/contraseña o Google, conversación guardada por cuenta, historial y mensajes en tiempo real.
- El proveedor Google debe activarse en Supabase Auth y configurarse su URL de retorno antes de usar ese método.
- El chat está limitado a texto por ahora. Las imágenes y archivos no se habilitarán hasta tener operativo y probado el borrado automático a las 72 horas.
- Finanzas conectadas a Supabase: ingresos, gastos, cobros pendientes, beneficio neto, objetivos mensuales, gráfica de evolución y exportación CSV.
- Los movimientos financieros y objetivos están protegidos por RLS para que cada cuenta autenticada solo gestione sus propios registros.
- Las prendas marcadas como vendidas generan automáticamente un ingreso en Finanzas, vinculado a la prenda y sin duplicados. Si se revierte la venta, el movimiento vinculado pasa a anulado; al volver a vender, se actualiza el mismo registro.
- Los movimientos generados desde Inventario se identifican y se gestionan desde la ficha de la prenda para evitar ediciones incoherentes.
- La sincronización completa entre pedidos, inventario y finanzas, exportación Excel/PDF y panel de administración siguen pendientes.

## Stack

- React, TypeScript y Vite.
- Supabase Postgres, Auth, Realtime y Storage.
- GitHub Pages para frontend estático.

## Verificación del frontend

La PR de esta fase verifica también la nueva sección conectada de pedidos e inventario.

La comprobación automatizada ejecuta `npm run build`, que realiza el chequeo de TypeScript y genera la versión de producción con Vite. Se ejecuta al abrir o actualizar una PR contra `main`, no en cada push, para evitar avisos repetidos por cada commit. El despliegue de Pages es manual hasta completar su configuración.

## Desarrollo local

```bash
npm install
npm run dev
npm run build
```

Copia `.env.example` a `.env.local` y configura:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`

Nunca incluyas una clave `service_role` o una clave secreta en el frontend.

## Base de datos

El proyecto Supabase `vinteg` contiene las tablas de catálogo, tarifas por lote, pedidos y líneas de pedido, además de tablas del espacio reseller. Los lotes semilla tienen `is_demo = true` y son datos ficticios. No deben utilizarse como oferta comercial.

Se han retirado los permisos de ejecución pública de las funciones privilegiadas detectadas por el asesor de seguridad. También se han retirado los privilegios de `anon` sobre las tablas financieras. La comprobación de permisos confirmó que `anon` no puede leer ni insertar movimientos y que `authenticated` conserva los permisos necesarios. El último análisis de seguridad devolvió cero avisos. El endpoint de pedido público permanece deshabilitado hasta sustituirlo por una función de servidor con validación y limitación de solicitudes.

## GitHub Pages

El workflow de despliegue está en `.github/workflows/deploy.yml`. Para activarlo, una persona adulta responsable debe:

1. Abrir **Settings → Pages** en el repositorio.
2. Elegir **GitHub Actions** como fuente de despliegue.
3. Añadir las variables de Actions `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY`.
4. Ejecutar de nuevo **Deploy Vinteg to GitHub Pages**.

La comprobación de TypeScript y Vite terminó correctamente en la PR #3, que verificó una versión anterior a la sección de pedidos e inventario actual. Vite se actualizó de 7.2.2 a 7.3.8 para corregir el aviso de severidad alta CVE-2026-39363. La nueva comprobación `npm audit --audit-level=high` y la compilación TypeScript/Vite pasaron en la PR #6. Esto confirma que no quedan avisos de severidad alta o crítica en esa auditoría; no equivale a certificar que no existan avisos de menor severidad. Pages debe habilitarse en los ajustes del repositorio para verificar el despliegue público.

## Alcance aprobado

Consulta [docs/PRODUCT_SPEC.md](docs/PRODUCT_SPEC.md) para las decisiones completas: catálogo, solicitudes sin pago, pedidos por llegar, inventario por lotes y prendas, finanzas, calculadoras, chat con inicio de sesión obligatorio y eliminación automática de imágenes del chat a las 72 horas (todavía pendiente de activar; el chat actual solo admite texto).

## Antes de usar con clientes

Una persona adulta responsable debe revisar y gestionar las cuentas comerciales, condiciones de compra, privacidad, conservación de datos, envíos y devoluciones. Hay que sustituir todos los datos e imágenes de ejemplo y completar las pruebas de seguridad antes de aceptar pedidos reales.
