# Vinteg

Plataforma de proveedor de ropa vintage al kilo con espacio privado para resellers. **No es un marketplace**: los clientes compran a Vinteg y pueden registrar su propio inventario, ventas y gastos, pero no pueden vender dentro de la plataforma.

## Estado actual

- Interfaz responsive para escritorio y móvil, con barra lateral en escritorio y navegación adaptada a móvil.
- Catálogo conectado a Supabase y con lotes de demostración claramente identificados.
- Filtros, vista de tarjetas/tabla, carrito multi-lote y precios por tramos independientes para cada lote.
- Estructura inicial de pedidos, inventario, finanzas y seis calculadoras.
- Solicitudes de compra reales temporalmente desactivadas hasta completar la protección contra abuso y revisar el flujo de privacidad.
- No hay pagos online.
- Chat privado conectado a Supabase: acceso obligatorio con email/contraseña o Google, conversación guardada por cuenta, historial y mensajes en tiempo real.
- El proveedor Google debe activarse en Supabase Auth y configurarse su URL de retorno antes de usar ese método.
- El chat está limitado a texto por ahora. Las imágenes y archivos no se habilitarán hasta tener operativo y probado el borrado automático a las 72 horas.
- Finanzas conectadas a Supabase: ingresos, gastos, cobros pendientes, beneficio neto, objetivos mensuales, gráfica de evolución y exportación CSV.
- Los movimientos financieros y objetivos están protegidos por RLS para que cada cuenta autenticada solo gestione sus propios registros.
- Exportación Excel/PDF, integración automática de pedidos e inventario con finanzas y panel de administración siguen pendientes.

## Stack

- React, TypeScript y Vite.
- Supabase Postgres, Auth, Realtime y Storage.
- GitHub Pages para frontend estático.

## Verificación del frontend

La comprobación automatizada ejecuta `npm run build`, que realiza el chequeo de TypeScript y genera la versión de producción con Vite. El build debe estar en verde antes de activar el despliegue público.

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

El workflow está preparado. Pages debe habilitarse en los ajustes del repositorio antes de poder verificar el despliegue. La última ejecución de compilación disponible corresponde a un commit anterior y falló por código sin uso; esos avisos se han corregido en commits posteriores, pero falta una ejecución nueva que confirme el build.

## Alcance aprobado

Consulta [docs/PRODUCT_SPEC.md](docs/PRODUCT_SPEC.md) para las decisiones completas: catálogo, solicitudes sin pago, pedidos por llegar, inventario por lotes y prendas, finanzas, calculadoras, chat con inicio de sesión obligatorio y eliminación automática de imágenes del chat a las 72 horas (todavía pendiente de activar; el chat actual solo admite texto).

## Antes de usar con clientes

Una persona adulta responsable debe revisar y gestionar las cuentas comerciales, condiciones de compra, privacidad, conservación de datos, envíos y devoluciones. Hay que sustituir todos los datos e imágenes de ejemplo y completar las pruebas de seguridad antes de aceptar pedidos reales.
