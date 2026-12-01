# 01 — Visión y alcance del MVP

**Proyecto:** Nube Quindío
**Documento:** visión, alcance, supuestos y métricas
**Versión:** 1.0
**Estado:** definitivo para el MVP

---

## 1. Resumen ejecutivo

Nube Quindío será una tienda online local de colchones, bases cama, camas, almohadas, protectores, accesorios y combos de descanso para Armenia, Quindío y municipios cercanos.

El negocio captará clientes principalmente desde Instagram, Facebook, TikTok, Google y WhatsApp. La tienda debe convertir ese tráfico en:

- una compra directa en la web, o
- una conversación de WhatsApp con el pedido ya registrado.

El mayor reto no es el carrito. Es modelar correctamente:

- las **variantes físicas** (medida, configuración, color, acabado),
- los **combos** que descuentan inventario de sus componentes,
- la **logística local** (entrega normal, voluminosa, dividida, con armado o recogida),
- y la **operación diaria** del propietario.

La arquitectura será un monolito modular pequeño: Go + Next.js + PostgreSQL. Sin microservicios, sin S3, sin cuentas de cliente y sin pasarela de pagos en el MVP.

---

## 2. Contexto del negocio

### 2.1 Quién compra

Personas en Armenia y municipios cercanos que están:

- amoblando una habitación,
- cambiando un colchón viejo,
- comprando un combo para pareja,
- adecuando un apartamento o casa,
- buscando entrega local, asesoría y facilidad de pago.

El tráfico llega desde el celular. La decisión de compra de un colchón suele requerir confianza, medidas claras y conversación con un asesor.

### 2.2 Quién vende

Un propietario o administrador único que necesita:

- publicar productos sin depender del desarrollador,
- cambiar precios y disponibilidad,
- gestionar combos,
- saber qué pedidos debe preparar y entregar,
- coordinar por WhatsApp,
- controlar stock,
- y entender qué publicidad genera pedidos.

### 2.3 Competencia y diferenciación

Compite con tiendas nacionales como Spring, Emma o Pullman, y con almacenes locales. La ventaja de Nube Quindío no será tener la tecnología más compleja, sino:

- **entrega local** en Armenia y municipios,
- **asesoría directa** por WhatsApp,
- **combos armados** para la medida que necesita el cliente,
- **precios claros** y disponibilidad real,
- **facilidad de pago** (transferencia, contraentrega o coordinación),
- **conocimiento local** de medidas, espacios y logística.

---

## 3. Problema

Un e-commerce de ropa puede resolverse con talla y color. Un colchón no.

Ejemplo:

- El mismo colchón en 100×190, 140×190 y 160×190 tiene precios distintos.
- Una base cama de 160×190 puede ser entera o dividida; cambia el transporte, la cantidad de piezas y el armado.
- Un colchón enrollado en caja se entrega distinto a uno tradicional.
- Un combo “doble” no es el mismo producto que un combo “queen”: cambian los componentes y el precio.
- Si se vende un combo, se deben descontar el colchón, la base y las almohadas reales.

Sin un modelo de variantes y combos, el negocio termina con:

- productos duplicados,
- stock inconsistente,
- precios desactualizados,
- pedidos que no se pueden empacar,
- y un administrador corrigiendo todo a mano.

---

## 4. Propuesta de valor

> **Tu descanso, más cerca de casa.**
>
> Colchones, bases cama y combos para tu hogar. Precios claros, asesoría personalizada y entrega en Armenia y municipios cercanos.

La tienda debe transmitir:

- calma y confianza (descanso),
- cercanía local,
- claridad en medidas y precios,
- facilidad para preguntar y comprar,
- respaldo de garantía y entrega.

---

## 5. Objetivos del MVP

### 5.1 Objetivos comerciales

1. Publicar el catálogo con medidas, precios y disponibilidad reales.
2. Recibir pedidos desde redes sociales y Google.
3. Cerrar ventas por WhatsApp sin perder el registro del pedido.
4. Aumentar el ticket promedio con combos.
5. Medir qué campañas generan visitas, conversaciones y pedidos.

### 5.2 Objetivos operativos

1. Que el propietario administre productos, variantes, imágenes y stock sin ayuda técnica.
2. Que sepa qué pedidos están pendientes, confirmados, listos y entregados.
3. Que el inventario no se descuadre al vender combos.
4. Que las tarifas de entrega se configuren por municipio.
5. Que las imágenes se administren desde Google Drive sin pagar S3.

### 5.3 Objetivos técnicos

1. Un solo dominio, sin CORS.
2. SEO técnico correcto para producto y categoría.
3. Previews de WhatsApp/Facebook con imagen y precio.
4. Transacciones seguras de inventario.
5. Despliegue simple y económico.
6. Documentación suficiente para que otra persona o agente continúe el proyecto.

---

## 6. Métricas del MVP

No se inventan metas absolutas antes de tener datos. Se medirán desde el primer día:

| Métrica | Para qué |
|---|---|
| Visitas por canal (Instagram, Facebook, TikTok, Google, directo) | Saber qué publicidad trae tráfico. |
| Productos más vistos | Decidir qué destacar y qué fotografiar mejor. |
| Agregados al carrito | Medir interés real. |
| Checkouts iniciados | Detectar fricción. |
| Pedidos creados | Medir conversión. |
| Clics a WhatsApp | Medir intención de compra asistida. |
| Ticket promedio | Evaluar combos y precios. |
| Pedidos pendientes vs. confirmados | Medir abandono y velocidad de cierre. |
| Tiempo hasta confirmación | Detectar cuellos de botella operativos. |
| Pedidos entregados / cancelados | Medir calidad del proceso. |
| Productos con stock bajo | Evitar ventas sin inventario. |

**Herramientas:** panel administrativo, Meta Pixel (con consentimiento), Google Analytics 4 opcional, UTM en pedidos y Google Search Console.

---

## 7. Alcance del MVP

### 7.1 Debe tener (Must)

- Catálogo con categorías.
- Productos con múltiples variantes por medida, configuración, color y acabado.
- Precio, precio anterior y stock por variante.
- Combos compuestos por variantes reales.
- Imágenes administradas desde Google Drive y servidas con caché local.
- Carrito persistente.
- Checkout como invitado.
- Cotización de envío por municipio.
- Creación de pedido antes de WhatsApp.
- Panel administrativo con productos, variantes, imágenes, combos, inventario, pedidos, zonas y configuración.
- Movimientos de inventario auditables.
- Confirmación transaccional de pedidos.
- SEO técnico y local.
- Políticas legales y consentimiento de datos.
- Diseño mobile-first.

### 7.2 Debería tener (Should)

- Exportación CSV de pedidos.
- Edición de datos de entrega antes de despachar.
- Cambio de contraseña del administrador.
- Captura de UTM en el pedido.
- Página de cobertura de envíos.
- Guía de medidas.
- FAQ con datos estructurados.
- Meta Pixel con consentimiento.
- Filtros por firmeza, tipo de núcleo, etiqueta, medida y precio.

### 7.3 Podría tener (Could)

- Google Analytics 4.
- Testimonios de Google Reviews.
- Página “Cómo elegir tu colchón”.
- Botón de compartir producto por WhatsApp.
- Recuperación de carrito abandonado por WhatsApp (manual, sin automatización).

### 7.4 No tendrá (Won't)

- Pasarela de pagos online en el MVP.
- WhatsApp Cloud API oficial, bandeja de conversaciones, copiloto, agente de IA o MCP en el MVP.
- Cuentas de cliente, login, fidelización, puntos, referidos.
- Cupones o motor de descuentos.
- Reseñas propias, blog o wishlist.
- POS, facturación electrónica, múltiples bodegas.
- Roles y permisos avanzados.
- Integración con transportadoras nacionales.
- Motor de volumetría u optimización de rutas.
- S3, Cloudinary, uploads multipart o biblioteca de medios.
- CMS externo, app móvil, multi-idioma, multi-moneda.
- Microservicios, Redis, colas, Kubernetes.

---

## 8. Journeys principales

### 8.1 Cliente desde Instagram

1. Ve una publicación o anuncio.
2. Entra a `/producto/colchon-ortopedico-comfort?sku=COL-ORT-140`.
3. La página muestra foto, precio, medida seleccionada, stock y entrega.
4. Elige cantidad y agrega al carrito.
5. Entra al checkout, escribe nombre, teléfono, municipio y dirección.
6. Ve el costo de envío y el total.
7. Crea el pedido.
8. La página de confirmación le muestra el resumen y un botón para enviar el pedido por WhatsApp.
9. Un asesor confirma disponibilidad, pago y entrega.

### 8.2 Cliente que prefiere preguntar

1. Entra a un producto.
2. Pulsa “Preguntar por WhatsApp”.
3. El mensaje sale con producto, medida y URL.
4. El asesor responde y, si quiere, arma el pedido desde el panel o invita al cliente a comprar en la web.

### 8.3 Propietario

1. Entra a `/admin`.
2. Revisa pedidos pendientes y stock bajo.
3. Confirma un pedido: el sistema descuenta stock de las variantes o componentes.
4. Cambia a preparación, listo, en ruta y entregado.
5. Registra el pago.
6. Agrega una nota interna.
7. Coordina por WhatsApp.
8. Al final del día revisa pedidos y pagos.

### 8.4 Administrador de catálogo

1. Crea el producto.
2. Agrega variantes con SKU, medida, precio y stock inicial.
3. Pega enlaces de Google Drive para las fotos.
4. El sistema valida las imágenes y las sirve con caché.
5. Agrega especificaciones y etiquetas.
6. Publica.
7. Si es combo, define sus componentes por variante.

---

## 9. Supuestos

- El negocio tiene o tendrá una cuenta de Google con Drive.
- Las imágenes se comparten públicamente; no contienen información privada.
- El catálogo inicial es de 10–30 productos y 100–300 variantes.
- Se esperan 10–50 pedidos mensuales al inicio.
- Hay una sola bodega o punto de despacho.
- Hay una sola persona administradora.
- La entrega se hace con vehículo propio o mensajería local.
- Se cobra en pesos colombianos.
- La atención es en español.
- El negocio puede responder WhatsApp en horario comercial.
- Se usarán fotos propias o con licencia; no se copiarán fotos de fabricantes sin permiso.
- Las tarifas de envío se definirán con el propietario antes del lanzamiento.
- La facturación electrónica no es requisito del MVP.
- El negocio revisará términos, privacidad y garantía con un abogado o contador.
- El MVP no requiere empresa registrada, WABA ni WhatsApp Cloud API.
- La empresa/RUT y la verificación de Meta se tramitarán antes de la Fase 3A/3D.
- Wompi no se integra hasta tener empresa registrada, cuenta bancaria y vinculación de comercio.

---

## 10. Riesgos y mitigaciones

| Riesgo | Impacto | Mitigación |
|---|---|---|
| Fotos y textos incompletos | Retrasa el lanzamiento | Empezar con 10–15 SKU principales y una guía de contenido. |
| Tarifas de envío mal definidas | Pedidos con flete incorrecto | Configurar zonas antes de lanzar y revisar con el propietario. |
| Google Drive no es un CDN con SLA | Imágenes lentas o caídas | Proxy con caché local; migrar a S3/R2 si crece. |
| Dos pedidos por la última unidad | Sobrevender | Descuento atómico al confirmar; conflicto 409; confirmación rápida. |
| WhatsApp manual se vuelve cuello de botella | Ventas frías | Plantillas, panel claro y rutina diaria; evaluar Fase 3A. |
| API oficial/agente/Wompi se intentan implementar antes de tiempo | Retrasa el MVP y agrega riesgo | Mantener Fase 3 documentada como futuro; no implementar sin empresa/RUT y validación. |
| Scope creep (cupones, cuentas, fidelización) | Retrasa el MVP | Documento de alcance y lista de “no hacer”. |
| Competencia nacional con más presupuesto | Menos visibilidad | Google Business Profile, contenido local, entrega y asesoría. |
| Drive con archivos privados o movidos | Imágenes rotas | Validación al guardar, instrucciones y carpeta estándar. |
| Datos personales mal tratados | Riesgo legal | Consentimiento, política, minimización y acceso restringido. |
| Dependencia de una sola persona | Operación frágil | Documentación y panel simple. |

---

## 11. Criterios de éxito del MVP

El MVP se considera listo cuando:

1. Un cliente puede entrar desde un link de Instagram, elegir medida, agregar al carrito, pagar/coordinar y crear un pedido.
2. El pedido existe en PostgreSQL antes de abrir WhatsApp.
3. El propietario puede confirmar el pedido y el stock se descuenta correctamente, incluidos los combos.
4. Dos confirmaciones simultáneas por la última unidad no dejan stock negativo.
5. El propietario puede crear un producto, variantes, fotos y un combo sin tocar la base de datos.
6. Las imágenes de Google Drive se ven en la tienda y en las previews de WhatsApp.
7. La tienda es usable en celular y tiene metadatos correctos.
8. Hay políticas de privacidad, términos, envíos y garantía publicadas.
9. Hay backups y un procedimiento de restauración probado.
10. El negocio puede operar un día completo sin ayuda del desarrollador.

El MVP **no** requiere empresa registrada, WhatsApp Cloud API, agente de IA, MCP ni Wompi. Esas capacidades se documentan como Fase 3 y solo se activan cuando el negocio tenga empresa/RUT, volumen de conversaciones y procesos probados.

---

## 12. Fase 3: WhatsApp oficial y agente

La Fase 3 no reemplaza el MVP; lo complementa cuando exista una necesidad real.

| Fase | Alcance | Requisito para activarla |
|---|---|---|
| **3A** | WhatsApp Cloud API + bandeja de atención humana + plantillas + opt-in. Sin IA. | Ideal: empresa/RUT en trámite; mínimo: portafolio no verificado con 250 destinatarios/24 h; 20–30 conversaciones/día o pérdida de mensajes. |
| **3B** | Copiloto IA: sugiere respuestas, precio y envío; el humano aprueba. MCP de solo lectura. | 3A estable; 50+ conversaciones/semana; catálogo estable. |
| **3C** | Agente autónomo controlado: responde, cotiza y crea pedido pendiente; handoff. | 3B con >80% de sugerencias aprobadas; menos de 1% de alucinaciones. |
| **3D** | Cierre con Wompi, webhook idempotente y pruebas de concurrencia. | Empresa registrada; Wompi aprobado; 3C estable. |

**Decisión actual:** no implementar la Fase 3 todavía. El MVP usa WhatsApp manual (`wa.me`) y cierra con transferencia o contraentrega.

Detalle: `docs/11-whatsapp-oficial-y-agente.md` y `docs/12-mcp-whatsapp.md`.
