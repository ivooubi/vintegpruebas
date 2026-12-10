# Vinteg — Legal readiness (España y UE)

**Estado: borrador de trabajo. No acredita cumplimiento ni autoriza a aceptar pedidos.** La titularidad, actividad económica, fiscalidad, contratos y documentos finales deben ser revisados por una persona adulta responsable y profesionales cualificados antes de publicar o tratar datos de clientes.

## 1. Estado técnico verificado

- El proyecto Supabase Vinteg tiene región primaria eu-west-1 (Irlanda, UE).
- Supabase Auth está configurado con persistSession true; la sesión se conserva en localStorage.
- Las tablas privadas de pedidos, chat, inventario y finanzas usan RLS/políticas de acceso por usuario o personal.
- El bucket lot-images es público y está limitado a imágenes JPEG/PNG/WebP de hasta 10 MB. Solo debe contener fotografías de catálogo que puedan ser públicas; nunca documentos, datos de clientes o fotos privadas.
- El catálogo demo ya no llama a Unsplash y se sustituyó Google Fonts por fuentes del sistema para reducir peticiones a terceros.
- No se han encontrado integraciones de analítica, píxeles de publicidad ni herramientas de seguimiento en el código revisado.
- No hay usuarios registrados ni filas de pedidos, conversaciones, mensajes, finanzas o inventario en el proyecto al hacer esta revisión.
- Las solicitudes reales, pagos, registro y chat están desactivados temporalmente.
- La región primaria de Supabase no significa que todo el tratamiento permanezca en Irlanda/UE. La FAQ vigente describe tratamiento fuera de región para datos de cuenta/facturación, soporte, telemetría/metadatos y parte de la entrega de contenido; señala transferencias a Singapur y Estados Unidos bajo Cláusulas Contractuales Tipo. Revisar el DPA aplicable, la evaluación de transferencias y la lista de subencargados: https://supabase.com/legal/privacy-resources/data-residency-and-transfers-faq y https://supabase.com/legal/customer-resources/data-processing-addendum.

## 2. Inventario preliminar de tratamientos (RGPD)

| Actividad | Datos | Finalidad | Base jurídica prevista (confirmar) | Proveedor |
|---|---|---|---|---|
| Cuenta | Email, ID, nombre visible; credenciales en Supabase Auth | Crear y proteger cuenta | Contrato/medidas precontractuales; seguridad | Supabase |
| Chat | Mensajes, IDs y fechas | Atender soporte e historial | Contrato/interés legítimo ponderado | Supabase |
| Pedidos | Nombre, email, teléfono, dirección, lotes, importes, estado | Tramitar y entregar pedidos | Medidas precontractuales/contrato; obligación legal | Supabase |
| Espacio reseller | Inventario, coste, precio, ventas, gastos, objetivos | Prestar herramientas privadas | Servicio solicitado/contrato | Supabase |
| Seguridad | Datos técnicos y registros | Seguridad, prevención de abuso, diagnóstico | Interés legítimo ponderado/obligación legal si procede | Supabase y hosting |

Este inventario debe convertirse en el Registro de Actividades de Tratamiento (RAT) del responsable. Identificar categorías de interesados, destinatarios, transferencias, medidas de seguridad, plazos y responsable de cada actividad. Evaluar si procede una EIPD/DPIA y si es obligatorio designar DPD según los criterios del art. 37 RGPD.

## 3. Bloqueos antes de producción

### Titular y modelo de negocio
- [ ] Definir titular legal adulto o entidad, forma jurídica, NIF, domicilio, correo y teléfono.
- [ ] Confirmar que el titular puede contratar servicios, asumir obligaciones fiscales y firmar contratos con proveedores.
- [ ] Decidir si se venderá exclusivamente B2B o también B2C. No basta con llamar reseller al cliente: importa para qué compra realmente.
- [ ] No iniciar actividad comercial, abrir pagos ni aceptar pedidos mientras estos puntos estén sin resolver.

### RGPD / LOPDGDD
- [ ] Completar identidad y contacto del responsable en todas las capas informativas.
- [ ] Habilitar un correo/canal real para derechos: acceso, rectificación, supresión, oposición, limitación, portabilidad y retirada de consentimiento.
- [ ] Aprobar plazos concretos de conservación y borrado para cuentas, mensajes, solicitudes, facturas, inventario, logs y copias.
- [ ] Definir proceso de borrado/exportación de cuenta, sin eliminar documentos que deban conservarse legalmente.
- [ ] Firmar/revisar DPA con Supabase y cualquier proveedor que trate datos por cuenta del titular; revisar subencargados y transferencias internacionales, incluidas las transferencias a Singapur/EE. UU. descritas por Supabase y las Cláusulas Contractuales Tipo/medidas suplementarias que correspondan.
- [ ] Revisar Google OAuth antes de activarlo; documentar datos comunicados a Google y proveedor de identidad.
- [ ] Preparar procedimiento de brechas: detección, registro, evaluación de riesgo y notificación a AEPD cuando proceda (art. 33 RGPD: 72 horas desde que el responsable tenga constancia, salvo excepción).
- [ ] Revisar RLS, permisos de Storage, cuentas de personal, MFA, backups, logs, exportación y borrado.
- [ ] Mantener RAT; valorar EIPD y DPD si la naturaleza/escala lo exige.
- [ ] Definir política para no admitir cuentas de menores como clientes profesionales y revisar art. 7 LOPDGDD (consentimiento propio a partir de 14 años, sin perjuicio de reglas de capacidad contractual).

### Cookies y tecnologías similares
- [ ] Inspeccionar en navegador limpio cookies, localStorage, sessionStorage, IndexedDB, service workers, scripts y solicitudes de red.
- [ ] Confirmar que la sesión localStorage de Supabase es estrictamente necesaria para la función de cuenta solicitada y explicarla en privacidad/cookies.
- [ ] No cargar analítica, publicidad, píxeles o tecnologías no necesarias antes del consentimiento.
- [ ] Si se añaden tecnologías no exentas, instalar CMP con aceptar/rechazar al mismo nivel, configuración por finalidades y retirada sencilla.
- [ ] No mostrar un banner de consentimiento fingiendo que hay cookies opcionales si no existen; describir la realidad técnica.

### LSSI y contratación online
- [ ] Completar aviso legal conforme al art. 10 LSSI: titular, domicilio, email, NIF, registro si procede y datos adicionales de actividad.
- [ ] Publicar condiciones claras, idioma, pasos de contratación, corrección de errores, archivo del contrato y confirmación en soporte duradero.
- [ ] Antes de cada pedido mostrar características, precio total, impuestos, envío, disponibilidad, pago y restricciones.
- [ ] Mantener confirmación del pedido y la información contractual en soporte duradero.
- [ ] Revisar comunicaciones comerciales y consentimiento/opt-out aplicable antes de enviar emails promocionales.

### Consumidores (si se vende B2C o a personas que actúan como consumidores)
- [ ] Cumplir información precontractual del TRLGDCU, incluido vendedor, dirección, email, teléfono, características, precio total, impuestos, entrega, pagos, reclamaciones y desistimiento.
- [ ] Informar del desistimiento general de 14 días naturales en ventas a distancia y sus excepciones; ofrecer formulario y proceso de reembolso.
- [ ] Informar de garantía legal de conformidad y remedios; adaptar a bienes de segunda mano conforme a la normativa española.
- [ ] No usar una cláusula general sin devoluciones que suprima derechos imperativos.
- [ ] Revisar mecanismos de resolución extrajudicial de litigios que sean aplicables. No añadir enlaces antiguos a la plataforma ODR europea ya discontinuada.

### Producto: ropa vintage / usada
- [ ] Verificar la seguridad de productos usados antes de ponerlos en el mercado; el GPSR (UE) 2023/988 incluye productos usados dentro de su ámbito general, con excepciones específicas.
- [ ] Revisar trazabilidad, identificación del operador económico, información de seguridad y procedimiento para retirar/avisar sobre productos peligrosos cuando proceda.
- [ ] Revisar Reglamento (UE) 1007/2011 sobre denominaciones de fibras y etiquetado de composición textil, excepciones y responsabilidades según papel de proveedor/distribuidor.
- [ ] Definir proceso de inspección de lotes, defectos, prendas contaminadas o peligrosas y criterios verificables de calidad A/B.
- [ ] Evitar afirmar marcas, composición, origen o estado que no se haya verificado.


### Ley de Servicios Digitales (DSA)
- [ ] Analizar formalmente si el alojamiento de mensajes privados del chat constituye un servicio de alojamiento/intermediación bajo el Reglamento (UE) 2022/2065 y qué obligaciones básicas resultan aplicables.
- [ ] El chat actual no difunde contenido de usuarios al público y Vinteg no es un marketplace; no asumir que las obligaciones específicas de plataformas en línea o trazabilidad de comerciantes se aplican sin cambiar el producto.
- [ ] Si se habilita contenido público, reseñas, anuncios, publicaciones o ventas de terceros, reevaluar inmediatamente la clasificación DSA y las obligaciones adicionales.
- [ ] Si se confirma que Vinteg presta un servicio de alojamiento sujeto al DSA, establecer punto de contacto, canal de notificación de contenido ilícito y procedimiento de respuesta/transparencia que corresponda. Revisar las exenciones y obligaciones proporcionales para microempresas.

### Fiscalidad, envases y actividad
- [ ] Obtener asesoramiento sobre alta/forma de actividad, IVA, régimen especial de bienes usados (si procede), facturación y obligaciones contables.
- [ ] Revisar ventas intracomunitarias, NIF-IVA/VIES y OSS cuando la operativa transfronteriza lo haga aplicable.
- [ ] Revisar obligaciones de envases y responsabilidad ampliada del productor bajo RD 1055/2022 según quién introduzca/envase/importa los productos y tipo de embalaje.
- [ ] Definir facturas, numeración, impuestos, gastos de envío y conservación documental antes de cobrar.

## 4. Documentos que deben completarse

1. Aviso legal con identidad real y datos de contacto.
2. Política de privacidad con información por capas, bases jurídicas, destinatarios, transferencias, conservación, derechos y AEPD.
3. Política de cookies/almacenamiento con inventario real; CMP si hay tecnologías no exentas.
4. Condiciones de uso de cuenta y espacio reseller.
5. Condiciones de venta B2B y/o B2C según el modelo real.
6. Envíos, incidencias, devoluciones y desistimiento (cuando B2C).
7. Formulario de desistimiento (cuando B2C).
8. Información de contacto y canal para derechos/reclamaciones.
9. Registro interno de actividades, matriz de conservación, DPA, lista de subencargados y procedimiento de brechas.

## 5. Referencias oficiales

- RGPD (UE) 2016/679: https://eur-lex.europa.eu/legal-content/ES/TXT/?uri=CELEX:32016R0679
- LOPDGDD 3/2018: https://www.boe.es/eli/es/lo/2018/12/05/3
- LSSI-CE 34/2002: https://www.boe.es/eli/es/l/2002/07/11/34/
- AEPD — derecho de información: https://www.aepd.es/derechos-y-deberes/conoce-tus-derechos/derecho-de-informacion
- AEPD — guía de cookies: https://www.aepd.es/guias/guia-cookies.pdf
- TRLGDCU: https://www.boe.es/buscar/act.php?id=BOE-A-2007-20555
- Reglamento GPSR (UE) 2023/988: https://eur-lex.europa.eu/eli/reg/2023/988
- Reglamento textil (UE) 1007/2011: https://eur-lex.europa.eu/eli/reg/2011/1007/oj
- RD 1055/2022 de envases: https://www.boe.es/eli/es/rd/2022/12/27/1055
- Supabase GDPR: https://supabase.com/docs/guides/security/gdpr-compliance
