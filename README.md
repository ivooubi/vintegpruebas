# Vinteg

Plataforma de proveedor de ropa vintage al kilo con espacio privado para resellers. **No es un marketplace**: los clientes compran a Vinteg y pueden registrar su propio inventario, ventas y gastos, pero no pueden vender dentro de la plataforma.

## Estado actual

- Interfaz responsive para escritorio y móvil, con una navegación simplificada: Inicio, Catálogo, Compras e inventario, Ventas, Finanzas y Herramientas. Chat queda como ayuda secundaria.
- Catálogo conectado a Supabase y con lotes de demostración claramente identificados.
- Filtros, vista de tarjetas/tabla, carrito multi-lote y precios por tramos independientes para cada lote.
- Pedidos conectados a Supabase: cada reseller autenticado consulta sus pedidos y el estado de cada lote.
- Inventario conectado a Supabase: al marcar un pedido como entregado, el trigger existente crea el lote recibido; el reseller puede añadir prendas individuales, asociarlas a un lote, guardar coste y precio previsto y actualizar su estado.
- Los pedidos y el inventario son privados por usuario mediante RLS. Se retiraron todos los permisos de `anon` sobre pedidos, líneas de pedido y tablas de inventario.
- Seis calculadoras disponibles en el espacio reseller.
- Solicitudes de compra reales temporalmente desactivadas hasta completar la protección contra abuso y revisar el flujo de privacidad.
- Centro legal preliminar en la interfaz: aviso legal, privacidad, cookies/almacenamiento, condiciones de compra, envíos/devoluciones y contacto/derechos. Los datos del titular que faltan aparecen como pendientes; no son documentos definitivos.
- Inicio de sesión con correo y contraseña integrado con Supabase Auth para cuentas existentes. El acceso a Panel, Pedidos, Inventario, Finanzas, Calculadoras y Chat exige una sesión; el catálogo permanece público. El alta de cuentas, OAuth de Google y el chat siguen desactivados hasta completar la revisión adulta/legal y configurar sus proveedores. No había usuarios registrados en Supabase al preparar esta función.
- No se cargan Google Fonts ni imágenes remotas de Unsplash en el catálogo demo. Las imágenes de muestra son locales; las imágenes reales de catálogo usan el bucket público lot-images de Supabase y no deben contener datos personales.
- No se ha añadido un banner de cookies porque el código revisado no incorpora analítica ni publicidad; Supabase Auth utiliza localStorage para persistir la sesión solicitada. Se requiere auditoría de navegador antes de publicar y CMP previo si se incorporan tecnologías no necesarias.
- No hay pagos online.
- La autenticación de acceso existente ya está conectada. No se permite el autorregistro desde la web y no se han creado usuarios de prueba. La recuperación de cuentas y el proveedor Google quedan pendientes de la configuración y revisión correspondientes.
- Google OAuth no debe activarse hasta completar la revisión de privacidad, configurar el proveedor y documentar sus tratamientos.
- No se habilitarán imágenes ni archivos en el chat hasta tener operativo y probado el borrado automático y la política de conservación.
- Finanzas conectadas a Supabase: ingresos, gastos, cobros pendientes, beneficio neto, objetivos mensuales, gráfica de evolución y exportación CSV. El panel Inicio resume ingresos, gastos, beneficio, inventario, pedidos y movimientos recientes con datos reales de la cuenta.
- Los movimientos financieros y objetivos están protegidos por RLS para que cada cuenta autenticada solo gestione sus propios registros.
- Las prendas marcadas como vendidas generan automáticamente un ingreso en Finanzas, vinculado a la prenda y sin duplicados. Si se revierte la venta, el movimiento vinculado pasa a anulado; al volver a vender, se actualiza el mismo registro.
- Los movimientos generados desde Inventario se identifican y se gestionan desde la ficha de la prenda para evitar ediciones incoherentes.
- La sección Ventas muestra las prendas vendidas, fecha, precio cobrado, coste asignado y margen. Se alimenta del estado de las prendas y no duplica el registro financiero.
- La experiencia del reseller está organizada alrededor del flujo compras → inventario → ventas → finanzas. El panel principal no utiliza importes de demostración: si la cuenta está vacía, muestra un estado inicial y accesos para empezar.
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

Consulta [docs/PRODUCT_SPEC.md](docs/PRODUCT_SPEC.md) para las decisiones completas: catálogo, solicitudes sin pago, pedidos por llegar, inventario por lotes y prendas, finanzas, calculadoras, chat previsto para usuarios profesionales adultos (temporalmente desactivado por revisión legal).

## Legal y privacidad

Consulta docs/LEGAL_READINESS.md para el inventario de datos, el estado de privacidad/cookies y las tareas legales pendientes en España y la UE. Las páginas legales de la interfaz son borradores y contienen campos sin completar. La región primaria de Supabase es eu-west-1 (Irlanda, UE), pero algunos datos operativos/soporte pueden tratarse fuera de región, incluidas transferencias a Singapur y EE. UU. descritas por Supabase. Revisar DPA, subencargados y garantías internacionales.

## Antes de usar con clientes

Una persona adulta responsable debe revisar y gestionar las cuentas comerciales, condiciones de compra, privacidad, conservación de datos, envíos y devoluciones. Hay que sustituir todos los datos e imágenes de ejemplo y completar las pruebas de seguridad antes de aceptar pedidos reales.


## Inventario por peso y coste real (integrado en Supabase)
- Cada prenda asociada a un lote debe registrar su peso en kg.
- La base de datos bloquea pesos no válidos y evita que la suma de prendas supere los kilos recibidos del lote, también ante actualizaciones concurrentes.
- Los kilos sin desglosar se recalculan automáticamente como kilos recibidos menos peso de prendas asignadas.
- Cada lote guarda el coste de compra y el envío manual. El coste de adquisición de cada prenda se calcula por peso, incluyendo la parte proporcional del envío.
- Corregir kilos, compra o envío de un lote recalcula el peso disponible y los costes unitarios.
- Al marcar una prenda como vendida, Finanzas registra ingreso y coste de mercancía vendida vinculados a la prenda. El margen por prenda es el precio cobrado menos el coste asignado.
- El coste de mercancía vendida se reconoce en la fecha de venta para calcular margen/beneficio; no representa un nuevo pago de caja en esa fecha. No registrar además ese mismo coste como gasto manual o se duplicará el cálculo.
- Las migraciones remotas están versionadas en Supabase como `20261210210651_add_weight_based_inventory_cost_allocation`, `20261210211325_refresh_remaining_kg_when_detaching_items` y `20261210211724_tighten_inventory_weight_precision`, conservadas en `supabase/migrations/`.
- La comprobación end-to-end con una cuenta autenticada sigue pendiente: el proyecto no tiene usuarios ni datos de inventario. No se crearon cuentas o datos de prueba.
