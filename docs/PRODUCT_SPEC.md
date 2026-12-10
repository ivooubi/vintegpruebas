# Vinteg — Product specification

## Product
Vinteg is a vintage-by-the-kilo supplier with a reseller workspace. It is not a marketplace: customers can buy from Vinteg and optionally manage their own private business records, but cannot list or sell products through Vinteg.

## Approved visual identity
- Warm off-white: #F7F5EF
- Soft black: #20201D
- Mustard accent: #D7AA2B
- DM Sans + Space Grotesk
- Practical, modern, commercial; not luxury/premium
- Responsive light/dark/system theme

## Public website
Home, catalog, pricing, how it works, FAQ, contact, sign in and registration.
Catalog supports visual cards and table view, search and filters. Lot detail includes real photos, categories, quality/condition, brands that may appear, minimum kilos, available stock, per-kg price and per-lot volume tiers. Only verified lot information is displayed.
Cart supports multiple lots in one request. Discount tiers are calculated independently for each lot. Shipping is entered manually by the Vinteg administrator. Orders are requests; no online payment in this phase.

## Reseller account
Authentication by email/password and Google. Buying as guest remains available. Chat, saved conversations, inventory and financial tools require sign-in.
Private workspace includes dashboard, orders, inventory, finances, calculators and chat. Each reseller can access only their own private records.
Desktop uses a left sidebar. Mobile uses a fixed bottom navigation. Tablet uses an adaptive layout.
Dashboard combines a business summary and available lots.

## Orders
Statuses: request received, pending confirmation, accepted, preparing, shipped, delivered, rejected and cancelled.
Order details include lots, kilos, price breakdown, contact/shipping details, manual shipping cost and status history.
Delivered orders create an inventory entry automatically. Reseller can edit or remove erroneous inventory entries without changing the source order.
Pending purchases appear as “Pedidos por llegar” until delivery.

## Inventory
Two views: batches/lots and individual garments. A batch can be split into individual garments. Cost allocation supports both automatic average cost and manual per-garment costs. All corrections are editable and traceable.

## Finance tools
- Income, expenses and net profit (manual entries currently connected to Supabase)
- Monthly performance charts (last six months)
- Outstanding receivables (pending income)
- Monthly sales and profit targets (saved per account)
- CSV export currently available; Excel/PDF export remains pending
- Financial entries can be edited and deleted
- Per-garment and per-lot cost allocation and profit analytics remain pending

## Calculators
- Cost per garment
- Suggested selling price
- Profit and margin
- Volume discount by kg
- Lot profitability
- Break-even point

## Chat and media retention
Chat requires a signed-in account. Conversations are private and retained as text history. Chat images are automatically deleted 72 hours after upload; the UI explains the expiry. Catalog lot images are not affected. Any files needed to document an unresolved order issue must be handled through a separate, explicitly retained order attachment flow rather than silently relying on expiring chat media.

## Notifications
In-app and email notifications for order events and new chat messages. Reseller can configure email preferences.

## Admin
Separate restricted administrator workspace:
- Create/edit/archive lots, manage real photos and stock
- Configure each lot's own price and volume tiers
- Manage requests and status history
- Set shipping cost manually
- View customer contact details and order history
- Manage chat
- View aggregate Vinteg sales statistics
- Edit FAQ content

## Security and platform
- Supabase Auth, Postgres, Realtime and Storage.
- RLS on every exposed table; ownership checks on all reseller data.
- Admin authorization must use trusted server-controlled role data, never editable user metadata.
- Never expose service-role/secret keys in the browser.
- Guest order requests must be protected against abuse and collect only necessary personal data.
- No online payment processing in this phase.
- GitHub Pages is static hosting; Supabase provides backend services.
- Never use invented demo stock, pricing, revenue or profit as real business data. Demo figures must be clearly labelled.

## Implementation status
- Responsive frontend foundation and design system: initial version committed.
- Catalog: connected to Supabase; demo seed rows are labelled as examples.
- Cart: visual request flow is present; real guest order submission remains disabled pending server-side abuse protection and privacy review.
- Authentication: email/password UI is connected to Supabase Auth; email confirmation follows the project Auth settings. Google OAuth UI is present but requires enabling/configuring the provider and allowed redirect URLs in Supabase.
- Chat: authenticated customer conversation, text history and Realtime message subscription are implemented against the existing RLS-protected tables. The current chat supports text only.
- Finance: private manual income/expense records, period filters, net result, pending receivables, six-month chart, monthly targets, entry editing/deletion and CSV export are implemented. Excel/PDF and automatic links to orders/inventory remain incomplete.
- Orders and inventory now read/write reseller-owned data through RLS. Delivered orders create inventory batches through the existing database trigger; resellers can add individual garments, assign them to a batch, set cost/asking price and update garment status. Sales recorded from inventory now create one linked income transaction in Finance using a database trigger and a unique inventory-item link. Reversing a sale voids the linked transaction; marking it sold again updates the same transaction. Automatically generated finance rows are read-only in the Finance view and are managed from Inventory. Item-weight tracking, full order-to-finance purchase cost flow, admin workflows, notifications and chat media retention automation remain incomplete.
- CI/deployment still needs a successful build run and GitHub Pages configuration.

## Implementation phases
1. Responsive frontend foundation and design system.
2. Catalog, lot management, cart and guest order request interface.
3. Authentication and private text chat foundation.
4. Reseller inventory, finance persistence and calculators.
5. Admin workflows, notifications and chat media lifecycle cleanup.
6. Security review, accessibility, build checks and deployment.

## Open operational requirements
Before production: adult responsible person must handle any commercial accounts, contracts, payments or legally binding business operations. Confirm shipping, returns, privacy notice, terms and data-retention policy. Configure Google OAuth credentials and production redirect URLs.


## Legal, privacidad y cumplimiento (fase preliminar)

- Centro legal visible con aviso legal, privacidad, cookies/almacenamiento, condiciones de compra, devoluciones y contacto/derechos.
- La documentación es un borrador: faltan identidad y datos de contacto del titular, bases definitivas, plazos de conservación, revisión de proveedores y condiciones B2B/B2C.
- Registro y chat están temporalmente bloqueados; las solicitudes reales y pagos continúan desactivados.
- No se cargan fuentes Google ni imágenes de Unsplash en el catálogo demo. Supabase Auth conserva la sesión en localStorage para la función de inicio de sesión.
- No hay banner de cookies opcionales porque no se han incorporado analítica ni publicidad. Debe realizarse auditoría en navegador y añadir una CMP antes de cualquier tecnología no necesaria.
- Supabase está en región primaria eu-west-1 (Irlanda). La residencia de la base principal no acredita por sí sola el lugar de copias, logs, soporte o subencargados.
- Ver lista de pendientes y alcance legal en docs/LEGAL_READINESS.md.


## Inventario por peso y coste de adquisición

- Cada prenda asociada a un lote requiere peso en kg.
- El peso asignado no puede superar los kilos recibidos; validación en PostgreSQL con bloqueo del lote para evitar sobreasignación concurrente.
- `remaining_kg` representa kilos todavía sin desglosar, calculados por trigger como total recibido menos suma de pesos asignados.
- El coste unitario se asigna por peso: (coste de compra del lote + envío manual) × peso de la prenda / kilos recibidos.
- Actualizar los kilos recibidos, coste de compra o envío recalcula costes unitarios y kilos restantes.
- En la venta se registra en Finanzas tanto el ingreso como el coste de mercancía vendida, con referencias separadas a la prenda para impedir duplicados.
- El margen bruto por prenda = precio de venta − coste de adquisición asignado. El coste se reconoce en la fecha de venta; no debe duplicarse como gasto manual.
- La rentabilidad por lote puede calcularse sumando ingresos de prendas vendidas y restando sus costes asignados; prendas no vendidas permanecen como inventario.


## Inventario por peso y coste de adquisición

- Cada prenda asociada a un lote requiere peso en kg.
- El peso asignado no puede superar los kilos recibidos; validación en PostgreSQL con bloqueo del lote para evitar sobreasignación concurrente.
- `remaining_kg` representa kilos todavía sin desglosar, calculados por trigger como total recibido menos suma de pesos asignados.
- El coste unitario se asigna por peso: (coste de compra del lote + envío manual) × peso de la prenda / kilos recibidos.
- Actualizar los kilos recibidos, coste de compra o envío recalcula costes unitarios y kilos restantes.
- En la venta se registra en Finanzas tanto el ingreso como el coste de mercancía vendida, con referencias separadas a la prenda para impedir duplicados.
- El margen bruto por prenda = precio de venta − coste de adquisición asignado. El coste se reconoce en la fecha de venta; no debe duplicarse como gasto manual.
- La rentabilidad por lote puede calcularse sumando ingresos de prendas vendidas y restando sus costes asignados; prendas no vendidas permanecen como inventario.
