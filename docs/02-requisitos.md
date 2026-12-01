# 02 — Requisitos funcionales y no funcionales

**Proyecto:** Nube Quindío
**Documento:** levantamiento definitivo de requisitos del MVP
**Versión:** 1.0

---

## 1. Convenciones

- **RF:** requisito funcional.
- **RNF:** requisito no funcional.
- **Prioridad:** `Must` (obligatorio), `Should` (deseable), `Could` (opcional).
- **Criterio de aceptación:** condición verificable, no una descripción vaga.
- **Fuera del MVP:** se lista al final y no se implementa sin una decisión explícita.

La nomenclatura usa módulos:

| Prefijo | Módulo |
|---|---|
| `CAT` | Catálogo |
| `VAR` | Variantes |
| `COM` | Combos |
| `MED` | Imágenes y medios |
| `ENV` | Envíos y zonas |
| `CAR` | Carrito |
| `CHK` | Checkout |
| `PED` | Pedidos |
| `ADM` | Administración |
| `INV` | Inventario |
| `MKT` | Marketing y SEO |
| `LEG` | Legal y privacidad |

---

## 2. Requisitos funcionales

### 2.1 Catálogo (`CAT`)

| ID | Requisito | Prioridad | Criterio de aceptación |
|---|---|---|---|
| RF-CAT-01 | Crear, editar, publicar y archivar productos. | Must | Un producto activo con al menos una variante aparece en el catálogo público. Un producto archivado deja de aparecer, pero sus pedidos históricos se conservan. |
| RF-CAT-02 | Administrar categorías de un nivel, con `parent_id` opcional para futuro. | Must | El admin puede crear, editar, ordenar y desactivar categorías. Una categoría con productos activos no se puede archivar sin confirmación. |
| RF-CAT-03 | Registrar nombre, slug, descripción corta, descripción, marca, categoría, etiquetas, firmeza, tipo de núcleo, specs, destacado y estado. | Must | Todos los campos se guardan y se muestran según corresponda. El slug es único y URL-safe. |
| RF-CAT-04 | Listar productos con filtros por categoría, medida, firmeza, tipo de núcleo, etiqueta, precio y disponibilidad; ordenar por destacados, precio y novedad. | Must | Los filtros se reflejan en la URL y devuelven resultados correctos. |
| RF-CAT-05 | Mostrar detalle de producto con variantes, imágenes, precio, stock, especificaciones, modalidad de entrega, combo y productos relacionados. | Must | La página funciona sin JavaScript para el contenido principal y el selector de variante actualiza precio, stock, imagen y SKU. |
| RF-CAT-06 | Buscar por nombre, marca y etiquetas sin distinguir tildes. | Must | Buscar “colchon” encuentra “Colchón”. La búsqueda vacía devuelve el catálogo. |
| RF-CAT-07 | Mostrar productos relacionados de la misma categoría. | Should | Se muestran hasta 4 productos activos, excluyendo el actual. |
| RF-CAT-08 | Archivar productos sin borrar pedidos históricos. | Must | Los `order_items` conservan nombre, SKU y precio aunque el producto se archive. |
| RF-CAT-09 | Mostrar “Desde $X” cuando las variantes tienen precios distintos. | Must | El precio mínimo corresponde a una variante activa y con stock o bajo pedido. |
| RF-CAT-10 | Mostrar disponibilidad: disponible, últimas unidades, agotado o bajo pedido. | Must | El estado se deriva de `track_stock` y `stock_quantity`; no se almacena un estado duplicado. |

### 2.2 Variantes (`VAR`)

| ID | Requisito | Prioridad | Criterio de aceptación |
|---|---|---|---|
| RF-VAR-01 | Todo producto vendible tiene al menos una variante. Los productos simples usan una variante “Única”. | Must | No se puede publicar un producto sin variante activa. |
| RF-VAR-02 | Cada variante tiene SKU único. | Must | Un SKU duplicado devuelve error de validación claro. |
| RF-VAR-03 | Cada variante tiene precio en COP y precio anterior opcional. | Must | El precio es entero positivo; el precio anterior, si existe, es mayor. |
| RF-VAR-04 | Cada variante tiene stock independiente y bandera `track_stock`. | Must | Si `track_stock=false`, se muestra “Bajo pedido” y no se descuenta stock. |
| RF-VAR-05 | Registrar medida, etiqueta de tamaño, configuración, color, acabado y dimensiones. | Must | La ficha y el selector usan estos campos; no se concatenan en un texto libre. |
| RF-VAR-06 | Registrar clase logística: `boxed`, `standard`, `oversized` o `split`; armado, número de bultos y peso opcional. | Must | La clase logística afecta la cotización de envío y se muestra al cliente. |
| RF-VAR-07 | Asociar imágenes a una variante. | Should | Al seleccionar la variante, se muestra su imagen si existe; si no, la del producto. |
| RF-VAR-08 | Activar o desactivar variantes individualmente. | Must | Una variante inactiva no se puede comprar ni aparece en el selector. |
| RF-VAR-09 | El selector de variante actualiza precio, precio anterior, stock, imagen y SKU. | Must | El cambio es inmediato, sin recargar la página. |
| RF-VAR-10 | No permitir editar el stock directamente desde el formulario de variante después de crearla. | Must | El ajuste se hace desde “Inventario” y genera un movimiento. |

### 2.3 Combos (`COM`)

| ID | Requisito | Prioridad | Criterio de aceptación |
|---|---|---|---|
| RF-COM-01 | Un combo es un producto con `is_bundle=true` y una o más variantes de combo. | Must | El combo aparece en `/combos` y en su categoría. |
| RF-COM-02 | Cada variante de combo tiene componentes: variante + cantidad. | Must | El admin puede agregar, editar y quitar componentes por variante. |
| RF-COM-03 | No permitir combos anidados. | Must | Un componente no puede ser una variante de otro combo. |
| RF-COM-04 | La disponibilidad del combo se calcula como el mínimo de `stock_componente / cantidad`. | Must | Si un componente tiene 8 y otro 3, el combo muestra 3 disponibles. |
| RF-COM-05 | Mostrar precio del combo y ahorro frente a comprar los componentes por separado. | Must | El ahorro se calcula con los precios actuales de las variantes; si es negativo, no se muestra como ahorro. |
| RF-COM-06 | Al vender un combo, guardar snapshot de sus componentes en el pedido. | Must | Cambiar el combo después no altera el pedido histórico. |
| RF-COM-07 | Al confirmar un pedido con combo, descontar stock de cada componente. | Must | El stock del combo no existe como stock propio; se descuentan los componentes. |
| RF-COM-08 | La logística del combo se deriva de sus componentes. | Must | Si un componente es voluminoso o requiere armado, el combo hereda la condición más restrictiva. |
| RF-COM-09 | Advertir si un combo no tiene componentes o si un componente está inactivo. | Must | No se puede publicar un combo inválido. |
| RF-COM-10 | Mostrar “Incluye” en la página del combo. | Must | Se listan los componentes con nombre, variante y cantidad. |

### 2.4 Imágenes y medios (`MED`)

| ID | Requisito | Prioridad | Criterio de aceptación |
|---|---|---|---|
| RF-MED-01 | Agregar imágenes a un producto mediante enlace de Google Drive. | Must | El admin pega el enlace, agrega alt y guarda; la imagen se muestra en la tienda. |
| RF-MED-02 | Normalizar los formatos comunes de Google Drive a un `file_id`. | Must | Se aceptan `/file/d/ID/view`, `/open?id=ID`, `/uc?id=ID`, `/uc?export=view&id=ID` y `/thumbnail?id=ID`. |
| RF-MED-03 | Validar que el archivo sea público y que el contenido sea una imagen. | Must | Un enlace privado o que devuelve HTML se rechaza con error claro y no se guarda. |
| RF-MED-04 | Servir las imágenes desde el dominio de la tienda con caché local. | Must | `GET /media/drive/{file_id}?w=1600` devuelve la imagen con `Cache-Control` largo. |
| RF-MED-05 | Permitir varias imágenes por producto o variante, con orden y texto alternativo. | Must | El admin puede reordenar y eliminar imágenes. |
| RF-MED-06 | Mostrar un placeholder si la imagen falla. | Must | La página no se rompe ni muestra un icono roto. |
| RF-MED-07 | Usar una URL misma-origen para Open Graph y datos estructurados. | Must | La preview de WhatsApp/Facebook usa `https://tienda.com/media/drive/...` con dimensiones adecuadas. |
| RF-MED-08 | Refrescar la caché de una imagen de Drive. | Should | El admin puede solicitar recarga si reemplazó el contenido del mismo archivo. |
| RF-MED-09 | No usar S3, Cloudinary ni uploads multipart en el MVP. | Must | No existe endpoint de subida de archivos ni credenciales de storage externo. |
| RF-MED-10 | Documentar el proceso de compartir en Drive. | Must | El admin ve instrucciones de “Cualquier persona con el enlace → Lector”. |
| RF-MED-11 | No guardar binarios en PostgreSQL. | Must | La tabla de imágenes solo contiene enlaces, `file_id`, alt, orden y relación. |
| RF-MED-12 | La caché debe ser descartable y reconstruible. | Must | Si se borra el volumen de caché, las imágenes se vuelven a descargar de Drive. |
| RF-MED-13 | Solo permitir proxy de hosts de Google Drive. | Must | Una URL externa arbitraria no se descarga desde el backend. |
| RF-MED-14 | Limitar tamaño, tiempo de espera y tipo de contenido. | Must | Una respuesta mayor al límite o que no sea `image/*` se rechaza. |

### 2.5 Envíos (`ENV`)

| ID | Requisito | Prioridad | Criterio de aceptación |
|---|---|---|---|
| RF-ENV-01 | Administrar zonas por departamento y municipio con tarifa base, recargo voluminoso, umbral de envío gratis, ETA y estado. | Must | El admin puede crear y editar zonas; el checkout solo muestra zonas activas. |
| RF-ENV-02 | Cotizar envío según zona y carrito. | Must | La cotización devuelve subtotal, envío y total; el cliente lo ve antes de crear el pedido. |
| RF-ENV-03 | Aplicar recargo por voluminoso o dividido una sola vez por pedido. | Must | Un pedido con dos bases voluminosas paga un solo recargo de la zona. |
| RF-ENV-04 | Aplicar envío gratis si el subtotal alcanza el umbral de la zona. | Must | Si aplica, `shipping_cop=0` y se muestra “Envío gratis”. |
| RF-ENV-05 | Si el municipio no está configurado, ofrecer cotización por WhatsApp y no crear pedido. | Must | El checkout muestra el enlace de WhatsApp y no permite enviar el formulario. |
| RF-ENV-06 | Mostrar la modalidad de entrega de cada variante. | Must | “Enrollado en caja”, “Entrega normal”, “Entrega especial” o “Base dividida”. |
| RF-ENV-07 | Permitir recogida en tienda. | Must | Si el cliente elige recogida, el envío es 0 y la dirección no es obligatoria. |
| RF-ENV-08 | No implementar volumetría, transportadoras ni rutas. | Must | El cálculo es por zona y clase logística, no por peso volumétrico. |
| RF-ENV-09 | Registrar fecha de entrega coordinada. | Should | El admin puede asignar `scheduled_delivery_date` y el cliente la ve en la confirmación. |

### 2.6 Carrito (`CAR`)

| ID | Requisito | Prioridad | Criterio de aceptación |
|---|---|---|---|
| RF-CAR-01 | Agregar una variante o combo con cantidad. | Must | El carrito muestra nombre, variante, precio y cantidad. |
| RF-CAR-02 | Cambiar cantidad y eliminar líneas. | Must | El subtotal se recalcula en el cliente; el servidor recalcula al cotizar. |
| RF-CAR-03 | Persistir el carrito al cerrar y volver a abrir el navegador. | Must | El carrito se guarda en `localStorage`. |
| RF-CAR-04 | Mostrar subtotal y aviso de que el envío se calcula en el checkout. | Must | No se inventa un costo de envío en el carrito. |
| RF-CAR-05 | Validar disponibilidad y precios antes de crear el pedido. | Must | Si un ítem no está disponible, el checkout lo indica y bloquea el envío. |
| RF-CAR-06 | Mostrar estado vacío con enlace al catálogo. | Must | Un carrito vacío no permite continuar al checkout. |
| RF-CAR-07 | Limitar la cantidad por línea a 10 o al stock disponible, el menor. | Must | No se pueden agregar cantidades negativas, cero o superiores al stock. |
| RF-CAR-08 | Evitar hydration mismatch del contador del carrito. | Must | El contador se muestra después de hidratar; no hay error en consola. |

### 2.7 Checkout (`CHK`)

| ID | Requisito | Prioridad | Criterio de aceptación |
|---|---|---|---|
| RF-CHK-01 | Permitir comprar como invitado, sin cuenta ni contraseña. | Must | El formulario no exige registro ni login. |
| RF-CHK-02 | Solicitar nombre, teléfono, municipio, dirección, barrio y notas; email opcional. | Must | Los campos obligatorios se validan en cliente y servidor. |
| RF-CHK-03 | Permitir entrega a domicilio o recogida en tienda. | Must | Si es recogida, se oculta la dirección y el envío es 0. |
| RF-CHK-04 | Cotizar el envío al seleccionar el municipio. | Must | El resumen muestra envío y total actualizados sin recargar. |
| RF-CHK-05 | Mostrar el total final antes de confirmar. | Must | El cliente ve subtotal, envío y total en COP. |
| RF-CHK-06 | Crear el pedido en PostgreSQL antes de abrir WhatsApp. | Must | El pedido existe con estado `pending_confirmation` antes de la redirección. |
| RF-CHK-07 | Generar un enlace de WhatsApp con resumen del pedido. | Must | El mensaje incluye número de pedido, ítems, total y datos de entrega. |
| RF-CHK-08 | Redirigir a una página de confirmación con token público. | Must | `/pedido/{numero}?token=...` muestra el resumen sin login. |
| RF-CHK-09 | Evitar pedidos duplicados por doble clic. | Must | Una `idempotency_key` repetida devuelve el mismo pedido, no crea otro. |
| RF-CHK-10 | Detectar cambio de precio o disponibilidad durante el checkout. | Must | Si el total cambió, el servidor responde `409 QUOTE_CHANGED` con la nueva cotización. |
| RF-CHK-11 | Incluir honeypot y rate limit. | Must | Un bot que llena el campo oculto o excede el límite no crea pedidos. |
| RF-CHK-12 | Permitir métodos de pago configurables: WhatsApp, transferencia y contraentrega. | Must | El checkout muestra solo los métodos habilitados en configuración. |
| RF-CHK-13 | No cobrar online en el MVP. | Must | No hay integración de pasarela ni campos de tarjeta. |
| RF-CHK-14 | Registrar aceptación de privacidad. | Must | Se guarda `privacy_accepted_at`; sin aceptación no se crea el pedido. |

### 2.8 Pedidos (`PED`)

| ID | Requisito | Prioridad | Criterio de aceptación |
|---|---|---|---|
| RF-PED-01 | Generar número de pedido legible y único. | Must | El pedido muestra `#1001` o superior. |
| RF-PED-02 | Manejar estados y transiciones válidas. | Must | El servidor rechaza una transición no permitida. |
| RF-PED-03 | Guardar snapshot de ítems, componentes, precios, nombre y SKU. | Must | Cambiar el catálogo no altera el pedido. |
| RF-PED-04 | Registrar historial de estados con fecha, admin y nota. | Must | El detalle muestra una línea de tiempo. |
| RF-PED-05 | Manejar estado de pago independiente del estado del pedido. | Must | Un pedido puede estar `confirmed` y `payment_status=pending`. |
| RF-PED-06 | Permitir notas internas. | Must | Las notas solo se ven en el admin. |
| RF-PED-07 | Permitir asignar fecha de entrega. | Should | La fecha se guarda y se muestra en la confirmación. |
| RF-PED-08 | Buscar y filtrar pedidos por número, nombre, teléfono, estado y fecha. | Must | El admin encuentra un pedido en menos de 5 segundos. |
| RF-PED-09 | Exportar pedidos a CSV. | Should | El CSV incluye datos del pedido, ítems, totales, estado y UTM. |
| RF-PED-10 | Editar datos de entrega antes de despachar. | Should | Se pueden corregir nombre, teléfono, dirección y notas; no cambia el precio. |
| RF-PED-11 | Cancelar un pedido y devolver stock si ya estaba confirmado. | Must | La devolución se hace una sola vez y queda en movimientos. |
| RF-PED-12 | No editar ítems ni precios de un pedido existente. | Must | Para cambiar productos se cancela y se crea otro pedido. |
| RF-PED-13 | Capturar UTM de origen. | Should | El pedido guarda `utm_source`, `utm_medium` y `utm_campaign`. |
| RF-PED-14 | Confirmar pedido con descuento atómico de stock. | Must | Si no hay stock, responde `409 OUT_OF_STOCK` y no deja stock negativo. |
| RF-PED-15 | Ser idempotente al confirmar y cancelar. | Must | Repetir la acción no descuenta ni devuelve stock dos veces. |

### 2.9 Administración (`ADM`)

| ID | Requisito | Prioridad | Criterio de aceptación |
|---|---|---|---|
| RF-ADM-01 | Login de un administrador con email y contraseña. | Must | Credenciales inválidas devuelven error genérico; login exitoso crea sesión. |
| RF-ADM-02 | Sesión en cookie `HttpOnly`, `Secure` en producción y `SameSite=Lax`. | Must | No se guarda token en `localStorage`. |
| RF-ADM-03 | Dashboard con pedidos pendientes, pedidos del día, ventas del mes, stock bajo y últimos pedidos. | Must | Los datos son accionables y se actualizan al entrar. |
| RF-ADM-04 | CRUD de categorías, productos y variantes. | Must | El admin puede publicar un producto completo sin tocar SQL. |
| RF-ADM-05 | Gestión de imágenes por enlace de Drive, alt, variante y orden. | Must | Validación, preview y reordenamiento funcionan. |
| RF-ADM-06 | Gestión de inventario con movimientos. | Must | Ajustar stock genera un movimiento con motivo. |
| RF-ADM-07 | Gestión de pedidos con estados, pago, notas y entrega. | Must | El admin puede operar un pedido de principio a fin. |
| RF-ADM-08 | Configuración de tienda: WhatsApp, redes, hero, pagos, estado abierto/cerrado. | Must | Los cambios se reflejan en la tienda. |
| RF-ADM-09 | Cambio de contraseña del administrador. | Must | Se invalida la sesión actual y se puede iniciar con la nueva. |
| RF-ADM-10 | Sin registro público ni roles. | Must | No existe endpoint de signup ni administración de usuarios. |
| RF-ADM-11 | Panel usable en celular para pedidos. | Should | Se puede confirmar y cambiar estado desde el teléfono. |

### 2.10 Inventario (`INV`)

| ID | Requisito | Prioridad | Criterio de aceptación |
|---|---|---|---|
| RF-INV-01 | Stock por variante, no por producto. | Must | Cada medida/color tiene su propio stock. |
| RF-INV-02 | Registrar movimientos con delta, stock resultante, motivo, referencia y admin. | Must | No existe cambio de stock sin movimiento. |
| RF-INV-03 | Soportar motivos: inicial, compra, venta, devolución, ajuste y daño. | Must | Cada motivo se muestra en el historial. |
| RF-INV-04 | No permitir editar stock directamente. | Must | El formulario de variante no expone un campo editable de stock después de crear. |
| RF-INV-05 | Configurar umbral de stock bajo por variante. | Must | El dashboard lista variantes en o por debajo del umbral. |
| RF-INV-06 | Confirmar pedidos con bloqueo y actualización condicional. | Must | Prueba de concurrencia: dos pedidos por la última unidad, uno gana, uno 409, stock final 0. |
| RF-INV-07 | Devolver stock al cancelar un pedido confirmado. | Must | Se registra movimiento `return` una sola vez. |
| RF-INV-08 | Mostrar historial de movimientos por variante. | Must | Se ve fecha, motivo, delta, stock resultante y referencia. |
| RF-INV-09 | No descontar stock de variantes con `track_stock=false`. | Must | Los productos bajo pedido no descuentan inventario. |

### 2.11 Marketing y SEO (`MKT`)

| ID | Requisito | Prioridad | Criterio de aceptación |
|---|---|---|---|
| RF-MKT-01 | Metadatos únicos por producto y categoría. | Must | `title`, `description`, canonical y Open Graph se generan en servidor. |
| RF-MKT-02 | Preview correcta en WhatsApp y Facebook. | Must | La URL misma-origen de la imagen responde 200 y tiene dimensiones adecuadas. |
| RF-MKT-03 | Datos estructurados de producto, tienda y FAQ. | Must | JSON-LD válido con precio, moneda COP, disponibilidad y URL. |
| RF-MKT-04 | Sitemap y robots. | Must | Sitemap incluye home, categorías, productos, combos y páginas legales; admin y checkout están bloqueados. |
| RF-MKT-05 | Botón de WhatsApp contextual en producto y checkout. | Must | El mensaje incluye producto, variante y URL. |
| RF-MKT-06 | Captura de UTM. | Should | El pedido guarda el origen de la campaña. |
| RF-MKT-07 | Meta Pixel con consentimiento. | Should | No se carga el pixel antes de aceptar cookies de marketing. |
| RF-MKT-08 | Google Analytics 4 opcional. | Could | Se activa por variable de entorno y respeta consentimiento. |
| RF-MKT-09 | Página de cobertura de envíos. | Must | Lista municipios, tarifas, ETA y condiciones de entrega. |
| RF-MKT-10 | Google Business Profile y NAP consistente. | Must | Nombre, dirección y teléfono coinciden en web, Google y redes. |
| RF-MKT-11 | No generar cientos de páginas automáticas por ciudad. | Must | Existe una página de cobertura útil y contenido local real. |
| RF-MKT-12 | Guía de medidas. | Should | Tabla de Sencillo, Semidoble, Doble, Queen y King con medidas. |
| RF-MKT-13 | FAQ con preguntas reales. | Should | Incluye envíos, garantía, pagos, medidas y armado. |
| RF-MKT-14 | Evitar afirmaciones médicas. | Must | “Ortopédico” se usa como categoría comercial, no como promesa de cura. |

### 2.12 Legal y privacidad (`LEG`)

| ID | Requisito | Prioridad | Criterio de aceptación |
|---|---|---|---|
| RF-LEG-01 | Publicar política de privacidad y tratamiento de datos. | Must | Incluye datos recolectados, finalidad, derechos y contacto. |
| RF-LEG-02 | Publicar términos y condiciones. | Must | Incluye pedidos, precios, pagos, envíos, garantía y retracto. |
| RF-LEG-03 | Publicar política de envíos, garantía y devoluciones. | Must | El cliente puede consultarla antes de comprar. |
| RF-LEG-04 | Registrar consentimiento de privacidad en el checkout. | Must | Se guarda fecha y hora de aceptación. |
| RF-LEG-05 | Mostrar datos del vendedor en el footer. | Must | Nombre, NIT o identificación, dirección, teléfono y correo. |
| RF-LEG-06 | Consentimiento de cookies para marketing. | Should | El pixel solo se activa tras aceptar. |
| RF-LEG-07 | Definir retención de datos. | Must | Los pedidos se conservan según obligación legal; los datos se minimizan. |
| RF-LEG-08 | Revisión legal externa. | Must | El propietario revisa los textos con abogado o contador antes de publicar. |

---

## 3. Requisitos no funcionales

| ID | Requisito | Criterio de aceptación |
|---|---|---|
| RNF-01 | Rendimiento web | LCP móvil < 2.5 s en 4G; páginas de producto renderizadas en servidor. |
| RNF-02 | Rendimiento API | p95 < 500 ms para catálogo y cotización en el entorno de producción. |
| RNF-03 | SEO | Metadatos, canonical, sitemap, robots y JSON-LD presentes; Lighthouse SEO > 95. |
| RNF-04 | Seguridad | Validación server-side, consultas parametrizadas, bcrypt, cookies seguras y rate limit. |
| RNF-05 | Consistencia de inventario | Transacciones y bloqueos; stock nunca negativo; conflicto 409. |
| RNF-06 | Idempotencia | Crear pedido, confirmar y cancelar no duplican efectos. |
| RNF-07 | Disponibilidad | Objetivo 99.5% mensual; health check y reinicio automático. |
| RNF-08 | Backups | PostgreSQL diario; RPO 24 h, RTO 4 h; restauración probada. |
| RNF-09 | Observabilidad | Logs JSON con request ID; errores 500 con ID para soporte. |
| RNF-10 | Accesibilidad | Contraste AA, foco visible, labels, navegación por teclado y alt en imágenes. |
| RNF-11 | Responsive | Mobile-first; checkout y admin de pedidos usables en celular. |
| RNF-12 | Mantenibilidad | Paquetes por feature; sin interfaces por entidad; sin capas vacías. |
| RNF-13 | Escalabilidad | Soporta 300 variantes y 50 pedidos/mes sin cambios de arquitectura. |
| RNF-14 | Privacidad | Minimización de datos, acceso restringido y retención definida. |
| RNF-15 | Resiliencia de imágenes | Caché local, placeholder, timeout y reconstrucción desde Drive. |
| RNF-16 | Costos | Sin S3, Cloudinary, Redis ni servicios gestionados adicionales en el MVP. |
| RNF-17 | Compatibilidad | Navegadores modernos; iPhone/Android de los últimos 3 años. |
| RNF-18 | Legal | Políticas publicadas y consentimiento informado. |

---

## 4. Requisitos futuros — Fase 3 (no MVP)

Estos requisitos están documentados, pero **no se implementan en el MVP**. Dependen de empresa/RUT, volumen de conversaciones, verificación de Meta y, para pagos, de Wompi.

### 4.1 WhatsApp oficial y atención humana (3A)

| ID | Requisito | Criterio de aceptación |
|---|---|---|
| F3-WA-01 | Integrar WhatsApp Cloud API oficial. | Un número dedicado envía y recibe mensajes a través de Meta. |
| F3-WA-02 | Verificar webhook con token y firma HMAC. | Un payload sin firma válida se rechaza. |
| F3-WA-03 | Guardar mensajes y estados con `wamid` único. | Un webhook duplicado no crea dos mensajes. |
| F3-WA-04 | Enviar texto libre solo dentro de la ventana de 24 h. | Fuera de la ventana se bloquea y se sugiere plantilla. |
| F3-WA-05 | Gestionar plantillas aprobadas de utilidad y marketing. | No se envía una plantilla no aprobada. |
| F3-WA-06 | Registrar opt-in y opt-out con fuente y fecha. | El marketing se bloquea para contactos sin opt-in o con opt-out. |
| F3-WA-07 | Bandeja `/admin/conversaciones`. | El asesor ve historial, estado, pedidos y puede responder. |
| F3-WA-08 | Handoff con resumen y pausa del bot. | El bot deja de responder y el asesor ve el resumen. |
| F3-WA-09 | Medir calidad, límites y costo por mensaje. | El panel muestra calidad, límite y costo estimado. |

### 4.2 Copiloto IA (3B)

| ID | Requisito | Criterio de aceptación |
|---|---|---|
| F3-WA-10 | MCP de solo lectura para catálogo, stock y envío. | El copiloto no puede crear pedidos ni enviar mensajes. |
| F3-WA-11 | Sugerir respuesta, producto y cotización. | El humano aprueba, edita o descarta antes de enviar. |
| F3-WA-12 | Citar la fuente de precio y stock. | La sugerencia incluye la variante y la cotización calculada. |
| F3-WA-13 | Medir aprobación y errores del copiloto. | Se registran sugerencias aprobadas, editadas y descartadas. |

### 4.3 Agente autónomo (3C)

| ID | Requisito | Criterio de aceptación |
|---|---|---|
| F3-WA-14 | Responder y cotizar automáticamente dentro de la ventana de 24 h. | Usa tools; no inventa precios ni stock. |
| F3-WA-15 | Crear pedido pendiente con idempotencia. | Un reintento no duplica el pedido. |
| F3-WA-16 | Escalar a humano por reglas definidas. | Garantía, descuento, queja, fuera de cobertura o baja confianza generan handoff. |
| F3-WA-17 | No confirmar pagos, stock ni precios. | El agente no tiene tools para esas acciones. |
| F3-WA-18 | Limitar mensajes, tokens y costo por conversación. | Al exceder el límite, se hace handoff. |

### 4.4 Cierre con Wompi (3D)

| ID | Requisito | Criterio de aceptación |
|---|---|---|
| F3-WA-19 | Crear link de pago Wompi para pedido pendiente. | El link se genera solo para un pedido válido. |
| F3-WA-20 | Procesar webhook de pago con idempotencia. | Un webhook repetido no confirma dos veces. |
| F3-WA-21 | Confirmar pedido y descontar stock al aprobar pago. | La transacción es atómica y no deja stock negativo. |
| F3-WA-22 | Probar concurrencia, pago duplicado, pago tardío y reembolso. | Todas las pruebas pasan antes de producción. |
| F3-WA-23 | No integrar Wompi sin empresa registrada. | La activación requiere RUT, cuenta bancaria y vinculación aprobada. |

### 4.5 Reglas de Fase 3

- La Fase 3A puede iniciar con portafolio no verificado y límite de 250 destinatarios/24 h, pero no se escala desde ahí.
- La verificación de empresa es requisito para escalar y para operar con holgura.
- El MCP y el agente solo se implementan después de 3A.
- Wompi solo se implementa después de empresa registrada y pruebas de concurrencia.
- Las tarifas de Meta se consultan con fecha y fuente; no se hardcodean.

Detalle: `docs/11-whatsapp-oficial-y-agente.md` y `docs/12-mcp-whatsapp.md`.

---

## 5. Fuera del MVP

No se implementará sin una decisión explícita y un documento de alcance:

- Pasarela de pagos online (Wompi, PSE, Nequi, tarjetas, Addi).
- WhatsApp Cloud API oficial, bandeja de conversaciones, copiloto, agente de IA o MCP.
- Webhooks de pago.
- Cuentas de cliente, login, recuperación de contraseña, perfil.
- Fidelización, puntos, gramos, referidos, juegos, cupones.
- Reseñas propias, blog, wishlist, newsletter.
- POS, facturación electrónica, notas crédito, reportes contables.
- Múltiples bodegas, traslados, proveedores, órdenes de compra.
- Roles y permisos (vendedor, bodeguero, domiciliario).
- Integración con transportadoras, guías, tracking automático, volumetría.
- S3, Cloudinary, uploads multipart, biblioteca de medios.
- CMS externo, editor visual, landing page builder.
- App móvil, PWA, multi-idioma, multi-moneda, marketplace.
- Microservicios, Redis, colas, Kubernetes.

---

## 6. Trazabilidad con los nodos de entrega

| Módulo | Nodo principal |
|---|---|
| `CAT`, `VAR`, `MED`, `MKT` | N1 Catálogo público / N2 Admin catálogo |
| `COM`, `INV` | N3 Inventario y combos |
| `ENV`, `CAR`, `CHK` | N4 Logística y checkout |
| `PED`, `ADM` | N5 Pedidos y confirmación |
| `LEG`, `MKT` | N6 Marketing y lanzamiento |
| `F3-WA-*` | Fase 3A–3D (post-MVP, no comprometida) |
| `RNF` | Transversal a todos los nodos |

La definición de cada nodo está en `docs/09-plan-de-entrega.md`.
