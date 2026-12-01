# 10 — Decisiones técnicas (ADR)

**Proyecto:** Nube Quindío
**Documento:** registro de decisiones de arquitectura
**Versión:** 1.0

Cada ADR describe el contexto, la decisión, las consecuencias y las alternativas consideradas.

---

## ADR-001 — Monolito modular Go + Next.js

**Contexto:** e-commerce local pequeño, un solo administrador, catálogo de 10–30 productos y 10–50 pedidos mensuales. El equipo quiere Go y Next.js.

**Decisión:** un solo binario Go para la API y una sola app Next.js para tienda y admin. Una base PostgreSQL. Paquetes por feature.

**Consecuencias:**

- Despliegue simple.
- Menos latencia y menos superficie de error.
- No se necesita service mesh, API gateway ni colas.
- Si el proyecto crece, se pueden separar módulos sin reescribir el dominio.

**Alternativas descartadas:** microservicios, Kubernetes, Next.js full-stack sin Go, backend en Node.

> Nota: para un MVP de este tamaño, Next.js full-stack sería más simple. Se mantiene Go + Next porque es una decisión explícita del proyecto. Si el objetivo cambia a minimizar esfuerzo, esta decisión debe revisarse.

---

## ADR-002 — PostgreSQL + SQL explícito, sin ORM

**Contexto:** el dominio tiene variantes, combos, snapshots y transacciones de stock. El equipo quiere control y transparencia.

**Decisión:** `pgx/v5`, SQL escrito a mano, migraciones con `goose`. Sin GORM, Ent, Prisma ni generador de consultas.

**Consecuencias:**

- Control total de queries e índices.
- Transacciones claras.
- Menos magia y menos dependencias.
- Más código de mapeo; se mitiga con `pgx.RowToStructByName` cuando aplique.

**Alternativas descartadas:** ORM, query builder, Prisma.

---

## ADR-003 — Producto, variante y combo

**Contexto:** un colchón o base cambia de precio, stock, empaque y logística según medida, configuración y acabado. Los combos son importantes.

**Decisión:**

- `products` es el agrupador comercial (SPU).
- `product_variants` es el SKU vendible, con precio y stock.
- Un combo es un producto con `is_bundle=true` y variantes de combo.
- `bundle_components` relaciona variante de combo con variantes reales y cantidades.
- No hay stock propio del combo.
- No se permiten combos anidados.

**Consecuencias:**

- Un combo puede tener variantes “Doble”, “Queen” y “King”.
- El stock se descuenta de componentes reales.
- La disponibilidad del combo es el mínimo de componentes.
- El pedido guarda snapshot de componentes.

**Alternativas descartadas:** producto con precio y stock únicos, tabla de atributos EAV, combo como simple descuento.

---

## ADR-004 — Stock al confirmar, no al crear

**Contexto:** el negocio cierra por WhatsApp y los pedidos pueden quedar pendientes. Reservar stock al crear bloquearía inventario por carritos abandonados.

**Decisión:** crear el pedido validando disponibilidad, sin descontar. Descontar al confirmar, en una transacción con bloqueo y `UPDATE ... WHERE stock >= cantidad`.

**Consecuencias:**

- Menos stock bloqueado.
- Dos pedidos pueden competir por la última unidad; el primero confirmado gana, el segundo recibe `409`.
- El admin debe confirmar rápido.
- Si se integra pago online, se agrega reserva con TTL en Fase 3D.

**Alternativas descartadas:** reservar al crear, descontar al crear, stock negativo con backorder.

---

## ADR-005 — Checkout invitado, sin cuentas de cliente

**Contexto:** el tráfico llega de redes y el ticket es alto; pedir registro aumenta la fricción. El negocio no necesita CRM en el MVP.

**Decisión:** compra como invitado. No hay tabla de clientes, login, perfil ni historial. El pedido se consulta con número + token público.

**Consecuencias:**

- Menos fricción y menos datos personales.
- No hay recompra automatizada ni historial de cliente.
- El admin busca pedidos por teléfono/nombre.
- Se pueden agregar cuentas en una fase posterior sin romper pedidos.

**Alternativas descartadas:** registro obligatorio, login social, CRM.

---

## ADR-006 — Envíos por zonas, sin volumetría

**Contexto:** la entrega es local en Armenia y municipios cercanos. Un motor de volumetría o transportadoras nacionales es innecesario.

**Decisión:** una tabla `delivery_zones` por municipio con tarifa base, recargo por voluminoso/divisible, umbral de envío gratis y ETA. El cálculo es determinista.

**Consecuencias:**

- Fácil de configurar y explicar.
- No cubre automáticamente direcciones rurales o nacionales.
- Fuera de cobertura se cotiza por WhatsApp.
- Si se expande, se agrega una capa de cotización.

**Alternativas descartadas:** motor de volumetría, integración con transportadoras, tarifa fija global.

---

## ADR-007 — Sesión de admin con cookie, sin JWT

**Contexto:** un solo administrador. Se necesita seguridad simple y logout real.

**Decisión:** sesión en `admin_sessions` con token aleatorio hasheado. Cookie `HttpOnly`, `Secure`, `SameSite=Lax`. Sin JWT en `localStorage`.

**Consecuencias:**

- Revocación real de sesión.
- Sin riesgo de XSS de token.
- Requiere consultar la sesión en cada request (barato con índice).
- No hay roles en el MVP.

**Alternativas descartadas:** JWT en localStorage, Basic Auth, OAuth.

---

## ADR-008 — Next.js same-origin con rewrites

**Contexto:** Next.js y Go corren como servicios separados. Se quiere evitar CORS y que las cookies funcionen.

**Decisión:** el navegador solo habla con el dominio de Next.js. Next reescribe `/api/*` y `/media/*` hacia Go. En desarrollo, `API_INTERNAL_URL=http://localhost:8080`.

**Consecuencias:**

- Sin CORS.
- Cookies same-origin.
- Previews sociales con URL de la tienda.
- Un solo dominio y certificado.
- Next.js es el único punto de entrada.

**Alternativas descartadas:** subdominios separados, CORS con credenciales, Vercel + API en otro dominio.

---

## ADR-009 — WhatsApp primero, pasarela después

**Contexto:** el ticket es alto, la venta requiere asesoría y el negocio ya usa WhatsApp. Una pasarela agrega integración, webhooks, conciliación y soporte.

**Decisión:** el MVP crea el pedido y ofrece un enlace `wa.me` con el resumen. Pagos: WhatsApp, transferencia y contraentrega configurable. Wompi en Fase 3D.

**Consecuencias:**

- Lanzamiento más rápido.
- El pedido queda registrado aunque el cliente no escriba.
- La operación depende de respuesta humana.
- La pasarela se agrega cuando haya volumen.

**Alternativas descartadas:** Wompi desde el día 1, checkout con tarjeta, mercado pago.

---

## ADR-010 — Imágenes en Google Drive + caché local

**Contexto:** se quiere evitar el costo y la complejidad de S3/Cloudinary. El negocio ya usa Google Drive. Variedades Danii implementó normalización de enlaces de Drive, pero los enlaces directos tienen fallos de permisos, HTML intersticial, CORS y previews sociales.

**Decisión:**

- Google Drive es el origen de las imágenes.
- El admin pega un enlace; el backend extrae el `file_id`.
- Se normaliza a `https://drive.google.com/thumbnail?id=FILE_ID&sz=w{tamaño}`.
- Se valida que sea público y que el contenido sea imagen.
- Se sirve al público como `/media/drive/{file_id}?w=1600`.
- Se cachea en disco (`MEDIA_CACHE_DIR`).
- No se usa S3, Cloudinary ni uploads multipart.
- No se proxean hosts arbitrarios.

**Consecuencias:**

- Costo de almacenamiento casi cero.
- URL misma-origen para SEO y previews.
- La caché absorbe caídas y límites de Drive.
- Drive no es un CDN con SLA; si falla, las imágenes ya cacheadas siguen.
- Si se reemplaza un archivo manteniendo el ID, hay que refrescar caché.
- Si el negocio crece, se migra a S3/R2 manteniendo el contrato de URLs.

**Alternativas descartadas:** enlaces directos de Drive, S3, Cloudinary, uploads locales, biblioteca de medios.

---

## ADR-011 — Specs JSONB + columnas estructuradas

**Contexto:** los productos tienen características variables (firmeza, altura, núcleo, garantía, material). No se quieren 50 columnas nulas ni una tabla EAV.

**Decisión:**

- Columnas estructuradas para lo que se filtra: `firmness`, `core_type`, `tags`, dimensiones, precio, stock.
- `specs` JSONB tipo array `[{label, value}]` para la ficha técnica.
- `tags` como `TEXT[]` con índice GIN.

**Consecuencias:**

- Filtros rápidos y simples.
- Ficha técnica flexible sin migraciones.
- El admin edita filas label/valor.
- No se puede filtrar por cualquier spec; si se necesita, se promueve a columna.

**Alternativas descartadas:** EAV, 50 columnas, JSONB para todo.

---

## ADR-012 — Sin fidelización, cupones ni reseñas en el MVP

**Contexto:** el negocio necesita vender y operar, no gamificar. Variedades Danii acumuló complejidad de puntos, gramos, juegos, referidos y POS.

**Decisión:** el MVP no incluye cuentas, puntos, cupones, reseñas, blog, wishlist, POS, facturación ni gamificación.

**Consecuencias:**

- Menos código y menos superficie de error.
- Menos datos personales.
- El enfoque es catálogo, combos, stock, pedidos y WhatsApp.
- Se pueden agregar después con validación de negocio.

**Alternativas descartadas:** replicar Variedades Danii, programa de puntos, cupones, reseñas.

---

## ADR-013 — WhatsApp manual en el MVP; Cloud API diferida

**Contexto:** no hay empresa registrada y el MVP necesita vender ya. La API oficial agrega WABA, número dedicado, método de pago, plantillas, opt-in, verificación y ventana de 24 h.

**Decisión:** el MVP usa WhatsApp manual (`wa.me` + WhatsApp Business app). La API oficial se implementa en Fase 3A, después de validar ventas y de registrar la empresa.

**Consecuencias:**

- No hay costo por mensaje de Meta en el MVP.
- No hay plantillas, métricas automáticas ni bandeja de conversaciones.
- La operación depende de WhatsApp Business y del tiempo humano.
- La Fase 3A queda documentada, no implementada.

**Alternativas descartadas:** API oficial desde el día 1, BSP, Meta Business Agent.

---

## ADR-014 — Atención humana antes de IA

**Contexto:** el ticket es alto y no hay conversaciones históricas. Un agente autónomo antes de validar catálogo, stock, envíos y objeciones es riesgoso.

**Decisión:** primero Fase 3A (bandeja humana, sin IA), luego Fase 3B (copiloto que sugiere y el humano aprueba), luego Fase 3C (agente autónomo con handoff). La autonomía se activa con métricas, no por calendario.

**Consecuencias:**

- Menos riesgo de alucinaciones y reclamos.
- Se generan datos reales para prompts, plantillas y evaluación.
- La automatización llega más tarde, pero con base.

**Alternativas descartadas:** agente autónomo desde el inicio, chatbot de reglas rígidas.

---

## ADR-015 — MCP con tools estrechas y red privada

**Contexto:** el agente necesita consultar catálogo, stock, envíos y crear pedidos, pero no debe tener acceso a Graph API, SQL ni secretos.

**Decisión:** servidor MCP en Go, Streamable HTTP, red privada y Bearer token. Tools estrechas que llaman a la API interna o a Graph API. Sin `graph_api_request` genérico. Sin tools para cambiar precios, stock o marcar pagos.

**Consecuencias:**

- Mayor seguridad y auditoría.
- Un servicio adicional (`cmd/mcp`), justificado por el aislamiento.
- El MCP no duplica reglas de negocio.
- El agente no ve tokens ni datos de otros contactos.

**Alternativas descartadas:** acceso directo a Graph API desde el LLM, tool genérica, SQL desde el agente.

---

## ADR-016 — Wompi después de empresa registrada y pruebas de concurrencia

**Contexto:** Wompi exige vinculación de comercio, RUT, cuenta bancaria y webhooks. Un cierre automático con pago antes de probar concurrencia puede cobrar dos veces o dejar stock inconsistente.

**Decisión:** Wompi se integra en Fase 3D, solo después de empresa registrada, vinculación aprobada, webhooks idempotentes y pruebas de pago duplicado, pago tardío, última unidad y reembolso.

**Consecuencias:**

- El MVP sigue con transferencia, contraentrega y confirmación humana.
- Menos riesgo financiero y operativo.
- La Fase 3D se activa cuando la operación y la empresa estén listas.

**Alternativas descartadas:** Wompi desde el MVP, link de pago sin webhook, confirmación manual sin conciliación.

---

## ADR-017 — Opt-in y ventana de 24 h como reglas de negocio

**Contexto:** WhatsApp exige opt-in y solo permite mensajes libres dentro de la ventana de 24 h. Enviar marketing sin permiso afecta la calidad y puede bloquear el número.

**Decisión:** modelar `whatsapp_contacts` con opt-in/opt-out, `whatsapp_conversations` con `csw_expires_at` y `fep_expires_at`, y `whatsapp_templates` con categoría/estado. El agente y la bandeja validan estas reglas antes de enviar.

**Consecuencias:**

- Cumplimiento de políticas de Meta.
- Menos spam y mejor calidad.
- Se necesita UI de opt-in y plantillas en Fase 3.
- El agente no puede enviar marketing a contactos sin permiso.

**Alternativas descartadas:** opt-in informal, envío masivo sin control, ignorar la ventana de 24 h.

---

## Resumen

| ADR | Decisión |
|---|---|
| 001 | Monolito modular Go + Next.js |
| 002 | PostgreSQL + SQL explícito |
| 003 | Producto, variante y combo |
| 004 | Stock al confirmar |
| 005 | Checkout invitado |
| 006 | Envíos por zonas |
| 007 | Cookie session admin |
| 008 | Next.js same-origin rewrites |
| 009 | WhatsApp primero, pasarela después |
| 010 | Google Drive + caché local |
| 011 | Specs JSONB + columnas |
| 012 | Sin fidelización/cupones/reseñas |
| 013 | WhatsApp manual en MVP; Cloud API diferida |
| 014 | Atención humana antes de IA |
| 015 | MCP con tools estrechas y red privada |
| 016 | Wompi después de empresa y concurrencia |
| 017 | Opt-in y ventana de 24 h como reglas |
