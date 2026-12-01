# 11 — WhatsApp oficial y agente

**Proyecto:** Nube Quindío
**Documento:** WhatsApp Cloud API, atención humana, copiloto y agente
**Versión:** 1.0
**Estado:** **Fase 3 — diseño futuro. No implementar en el MVP.**

---

## 1. Decisión de esta etapa

El MVP seguirá usando **WhatsApp manual** con enlaces `wa.me` y la app WhatsApp Business. No se implementará la API oficial, ni una bandeja de conversaciones, ni un agente de IA, ni MCP, ni Wompi.

Motivos:

- Todavía no hay empresa registrada.
- Wompi exige vinculación de comercio, RUT, cuenta bancaria y representante legal.
- La API oficial agrega onboarding, número dedicado, método de pago, plantillas, opt-in, ventana de 24 horas y control de calidad.
- Un agente autónomo antes de validar catálogo, stock, entregas y conversaciones reales es prematuro.
- La prioridad del MVP es vender, operar y aprender, no automatizar.

La API oficial, el copiloto y el agente se documentan para que el negocio pueda activarlos cuando existan las condiciones. **No forman parte del alcance del MVP.**

---

## 2. Manual vs. oficial

| Aspecto | MVP actual | Fase 3A |
|---|---|---|
| Canal | WhatsApp Business app + `wa.me` | WhatsApp Cloud API oficial |
| Número | El actual del negocio | Número dedicado |
| Mensajes | Manuales, sin plantillas | Texto libre dentro de 24 h + plantillas aprobadas |
| Historial | En el teléfono | En PostgreSQL + bandeja admin |
| Métricas | Manuales | Webhooks, estados y costos |
| Opt-in | Informal | Registrado con fuente y fecha |
| IA | No | No en 3A; copiloto en 3B |
| Empresa registrada | No requerida | Recomendada; puede iniciar no verificado con límites |
| Costo por mensaje | $0 | Tarifa Meta por mensaje entregado |

---

## 3. Precios oficiales en Colombia

**Fuente:** [Meta WhatsApp Business Platform Pricing](https://developers.facebook.com/docs/whatsapp/pricing) y [calculadora oficial](https://business.whatsapp.com/products/platform-pricing).
**Vigencia consultada:** tarifas efectivas desde el **1 de octubre de 2026**, en COP. Consulta realizada el **1 de diciembre de 2026**.
**Modelo:** cobro por mensaje entregado desde el 1 de julio de 2025. Los mensajes del usuario a la empresa no se cobran.

| Categoría | Tarifa COP | Equivalente aproximado USD | Uso |
|---|---:|---:|---|
| Marketing | **46,0227 COP** | ~0,0125 USD | Plantilla promocional fuera de la ventana de 24 h. |
| Utilidad | **2,9455 COP** | ~0,0008 USD | Confirmación de pedido, pago, entrega. |
| Autenticación | **2,9455 COP** | ~0,0008 USD | Códigos de verificación. No se usan en este proyecto. |
| Servicio | **2,9455 COP** | ~0,0008 USD | Respuesta libre dentro de la ventana de 24 h. |

### Incluido o gratis

- Mensajes entrantes del cliente: **gratis**.
- **1.000 mensajes de servicio gratis al mes** por número de negocio. Desde el mensaje 1.001 se cobra la tarifa de servicio.
- **Ventana de punto de entrada gratis (FEP):** si el cliente llega desde un anuncio click-to-WhatsApp y la empresa responde dentro de la ventana de servicio, se abre una ventana de hasta **7 días** en la que los mensajes de marketing, utilidad, autenticación y servicio no se cobran.
- Mensajes fallidos o no entregados: **no se cobran**.

### Ejemplos

| Escenario | Cálculo | Costo Meta |
|---|---|---:|
| 1.000 plantillas de marketing | 1.000 × 46,0227 | **46.023 COP** |
| 5.000 mensajes de servicio | 1.000 gratis + 4.000 × 2,9455 | **11.782 COP** |
| 1.000 plantillas de utilidad | 1.000 × 2,9455 | **2.946 COP** |
| Campaña desde anuncio click-to-WhatsApp | Hasta 7 días de FEP | **0 COP** en mensajes elegibles |

**Advertencias:**

- Meta puede actualizar tarifas cada trimestre (1 de enero, abril, julio y octubre).
- El 1 de enero de 2027 suben las tarifas de utilidad, autenticación y servicio para Colombia. Consultar la rate card vigente antes de lanzar.
- Las tarifas no incluyen impuestos; verificar la facturación.
- La moneda COP está disponible desde abril de 2026. Se elige al crear la cuenta de mensajería.
- No hardcodear tarifas en el código. Usar una tabla de tarifas con vigencia y fuente.

### Meta Business Agent

Meta ofrece su propio agente a **2 USD por millón de tokens**, aproximadamente 4–5 centavos USD por mensaje. No se usará en este proyecto: se pierde control del catálogo, las reglas, el MCP y la integración con el backend propio. Nuestro agente usaría un LLM externo + MCP + mensajes de servicio/plantillas.

---

## 4. Requisitos de Meta

### 4.1 Cuenta y app

1. Cuenta de Meta Business o portafolio empresarial.
2. App de Meta con el caso de uso “Conectar con clientes por WhatsApp”.
3. Cuenta de mensajería / WABA.
4. Método de pago en Billing Hub.
5. App en modo **Live** para producción.
6. Número de prueba de Meta para desarrollo; no sirve para producción.

Si la integración es para la WABA propia del negocio, normalmente no se requiere un App Review de terceros; confirmar el flujo en el dashboard. Si un partner gestiona la WABA, puede requerir permisos avanzados.

### 4.2 Número de teléfono

Meta **no vende números**. El número se compra o contrata con un operador colombiano (Claro, Movistar, Tigo, WOM, proveedor VoIP o línea fija de la empresa).

Debe cumplir:

- Ser propiedad de la empresa.
- Tener código de país y área; no se aceptan short codes.
- Poder recibir **SMS o llamada de voz**.
- Tener “scaled capabilities”; se recomienda un móvil.
- **No estar activo en WhatsApp**. Si ya está en WhatsApp, hay que eliminarlo o migrarlo mediante Embedded Signup.
- Poder recibir SMS/llamadas internacionales.
- Mantener el número a largo plazo.

Recomendaciones:

- Usar un **número dedicado** para la API, no el WhatsApp personal del dueño.
- Si es línea fija, usar verificación por **voz**, no SMS.
- Confirmar con el operador que la línea recibe llamadas internacionales.
- No comprar el número hasta que la Fase 3A esté aprobada.

### 4.3 Registro y seguridad

- Verificar el número por SMS o llamada.
- Definir **nombre visible** y perfil comercial.
- Configurar **PIN de verificación en dos pasos**.
- Registrar el número vía API (`POST /PHONE_NUMBER_ID/register`).
- Generar un **token permanente de usuario del sistema** con permisos:
  - `business_management`
  - `whatsapp_business_messaging`
  - `whatsapp_business_management`

### 4.4 Verificación de empresa y límites

| Concepto | Portafolio nuevo | Verificado |
|---|---|---|
| Destinatarios únicos/24 h fuera de ventana | 250 | 2.000+ |
| Números registrados | 2 | 20 |
| Plantillas | 250 | 6.000 |
| Nombre visible | Puede requerir revisión | Verificación |

- La verificación de empresa es una ruta de escalado. Sin ella se puede operar con límites pequeños.
- El escalado posterior a 2.000 es automático según calidad y uso.
- La verificación puede tardar días. Iniciarla antes del lanzamiento.
- La revisión de plantillas puede tardar hasta 24 h.
- El nombre visible puede ser rechazado; revisar las guías de Meta.

**Documentos:** Meta muestra el flujo exacto en Business Settings → Business info → Verification. Para Colombia suele solicitar registro mercantil, RUT, comprobante de dirección y dominio/correo corporativo. La lista exacta la define Meta. Confirmar con contador o abogado.

### 4.5 Webhooks

- Endpoint HTTPS público.
- Verificación `GET` con `hub.mode`, `hub.verify_token` y `hub.challenge`.
- Verificación de firma `X-Hub-Signature-256` con el app secret.
- Responder `200` rápido; procesar de forma asíncrona.
- Suscribirse a:
  - `messages`
  - `message_template_status_update`
  - `account_update`
  - `phone_number_quality_update`
  - `template_category_update`
  - `business_capability_update`
- Deduplicar por `wamid` y por estado.
- Guardar payload crudo para auditoría.

### 4.6 Plantillas y ventana de 24 horas

- El cliente escribe → se abre ventana de servicio de 24 h.
- Dentro de la ventana: mensajes libres (texto, imágenes, botones, listas, Flows).
- Fuera de la ventana: solo plantillas aprobadas.
- Plantillas:
  - **Utilidad:** confirmación, pago, entrega.
  - **Marketing:** promociones y recuperación; solo con opt-in.
  - **Autenticación:** no se usa.
- Las plantillas se revisan antes de enviarse.
- La calidad de la plantilla y del número afecta la entrega y los límites.

### 4.7 Opt-in

Antes de iniciar conversaciones o enviar marketing:

- El cliente debe dar su número y aceptar recibir mensajes.
- Se debe indicar el nombre del negocio y el tipo de comunicación.
- Guardar fecha, fuente y texto de aceptación.
- Respetar la baja inmediatamente.
- No enviar marketing a quien no haya dado opt-in.
- El opt-in puede ser web, WhatsApp con palabra clave, formulario físico o en persona.

---

## 5. Wompi y empresa registrada

Wompi no se integra en esta etapa.

Requisitos típicos:

- Empresa o persona natural registrada.
- RUT.
- Cuenta bancaria.
- Representante legal.
- Proceso de vinculación de comercio.
- Webhooks y conciliación.

**Orden recomendado:**

1. Validar MVP con WhatsApp manual, transferencia y contraentrega.
2. Registrar empresa/RUT.
3. Verificar Meta Business.
4. Activar Fase 3A (canal oficial + bandeja humana).
5. Activar Fase 3B (copiloto IA).
6. Integrar Wompi.
7. Probar concurrencia, idempotencia, pagos duplicados y reembolsos.
8. Activar Fase 3C/3D.

No se debe construir el cierre automático con pago antes de tener Wompi aprobado y probado.

---

## 6. Arquitectura futura

```mermaid
flowchart LR
    C[Cliente WhatsApp] --> M[Meta WhatsApp Cloud API]
    M -->|webhook| API[Go API<br/>internal/whatsapp]
    API --> DB[(PostgreSQL)]
    API --> Q[agent_jobs]
    Q --> AG[Agent worker<br/>internal/agent]
    AG --> LLM[LLM con tool calling]
    AG -->|MCP client| MCP[MCP Server<br/>cmd/mcp]
    MCP -->|API interna| API
    MCP -->|Graph API| M
    ADMIN[Admin Next.js] --> API
    ADMIN -->|inbox / handoff| DB
```

### Componentes

| Componente | Fase | Responsabilidad |
|---|---|---|
| `internal/whatsapp` | 3A | Webhook, firma, envío, plantillas, ventana 24 h, opt-in. |
| `/admin/conversaciones` | 3A | Bandeja humana, historial, respuestas, handoff. |
| `internal/mcp` + `cmd/mcp` | 3B | Servidor MCP con tools de catálogo, stock y envío. |
| `internal/agent` | 3B/3C | Worker que construye contexto, llama al LLM y ejecuta tools. |
| Wompi | 3D | Link de pago, webhook y conciliación. |

### Reglas

- El MCP no es una API de WhatsApp; es un adaptador de herramientas.
- El MCP no expone un `graph_api_request` genérico.
- El MCP no permite cambiar precios, stock ni marcar pagos.
- El token de WhatsApp vive en el servidor, nunca en el LLM.
- La cola es PostgreSQL (`agent_jobs`), no Redis.
- El webhook responde rápido y procesa asíncrono.
- El agente nunca confirma pagos ni inventario.
- Todo handoff queda auditado.

---

## 7. Fases

### Fase 3A — Canal oficial + atención humana

**Incluye:**

- Onboarding de Meta.
- Número dedicado.
- Webhook.
- Envío/recepción de texto y plantillas.
- Bandeja `/admin/conversaciones`.
- Opt-in/opt-out.
- Historial, estados y métricas.

**No incluye IA, MCP ni agente.**

**Requisitos:**

- Meta Business Portfolio.
- Número.
- Método de pago.
- Plantillas.
- Idealmente empresa/RUT y verificación.

**Puede operar no verificado:** sí, con 250 destinatarios/24 h y 2 números. No recomendado como estado permanente.

**Criterio de activación:**

- 20–30 conversaciones/día o pérdida de mensajes.
- Necesidad de plantillas, métricas o más de una persona.
- Empresa/RUT en trámite o listo.

---

### Fase 3B — Copiloto IA

**Incluye:**

- MCP con tools de solo lectura:
  - buscar producto,
  - ver variante,
  - consultar stock,
  - cotizar envío.
- LLM que sugiere respuesta.
- El humano aprueba, edita o descarta.
- No envía automáticamente.
- No crea pedidos.
- No cierra ventas.

**Criterio de activación:**

- 3A con conversaciones reales.
- 50+ conversaciones/semana.
- Preguntas repetitivas.
- Catálogo estable.
- El humano aprueba la mayoría de sugerencias.

---

### Fase 3C — Agente autónomo controlado

**Incluye:**

- Respuestas automáticas dentro de la ventana de 24 h.
- Catálogo, stock y cotización con tools.
- Creación de pedido pendiente.
- Handoff obligatorio para casos sensibles.
- No confirma pagos.
- No cambia stock.
- No edita precios.

**Criterio de activación:**

- 3B con >80% de sugerencias aprobadas.
- Menos de 1% de alucinaciones en pruebas.
- Handoff probado.
- Empresa verificada y límites holgados.

---

### Fase 3D — Cierre con Wompi

**Incluye:**

- Link de pago.
- Webhook idempotente.
- Confirmación de pago.
- Descuento de stock.
- Conciliación.
- Reembolsos.
- Pruebas de concurrencia.

**Criterio de activación:**

- Empresa registrada.
- Wompi aprobado.
- Webhooks y concurrencia probados.
- 3C estable.

---

### Fase 3E — Marketing y posventa

- Recuperación de carrito.
- Confirmaciones de pedido, pago y entrega.
- Recompra y reseñas.
- Solo con opt-in y calidad alta.

---

## 8. Comportamiento del agente

### Puede

- Responder en español, con tono cercano.
- Preguntar medida, ciudad, tipo de base y presupuesto.
- Buscar productos y variantes reales.
- Explicar firmeza, altura, núcleo, garantía y medidas.
- Cotizar envío por municipio.
- Recomendar combos.
- Crear pedido pendiente.
- Enviar resumen y link de pago.
- Dar seguimiento al pedido.
- Registrar opt-in/opt-out.
- Escalar a humano con resumen.

### No puede

- Inventar precios, stock o fechas.
- Prometer disponibilidad sin consultar la tool.
- Dar consejos médicos.
- Pedir datos de tarjeta.
- Confirmar pagos.
- Cambiar inventario o precios.
- Ofrecer descuentos no configurados.
- Insistir después de una baja.
- Enviar marketing sin opt-in.
- Ocultar que es un asistente virtual.

### Handoff obligatorio

- El cliente pide una persona.
- Garantía, devolución, reclamo o factura.
- Descuento o condición especial.
- Fuera de cobertura.
- Ticket superior al umbral de cierre automático.
- Dos fallos consecutivos de tools.
- Baja confianza o mensaje ambiguo.
- Cliente molesto.
- Audio/imagen que el agente no puede procesar.

El handoff genera un resumen: nombre, ciudad, necesidad, productos cotizados, precio, objeción y siguiente paso.

### Límites

- Máximo 10–20 mensajes automáticos por conversación.
- Máximo 20 tool calls por turno.
- Timeout de 10 s por tool.
- Un reintento por error; luego handoff.
- No repetir la misma pregunta.
- No enviar más de un mensaje por segundo.
- Guardar resumen y últimos mensajes, no todo el historial, para reducir tokens.
- Divulgar que es un asistente virtual en el primer contacto.
- Respetar `BAJA`, `STOP` o “no quiero más mensajes”.

---

## 9. Costos y presupuesto

### Costo por mensaje

| Concepto | Costo |
|---|---:|
| Marketing | 46,0227 COP |
| Utilidad | 2,9455 COP |
| Servicio | 2,9455 COP después de 1.000 gratis/mes |
| Entrante | 0 COP |
| FEP click-to-WhatsApp | 0 COP en mensajes elegibles |

### Costo del agente

- Mensajes de WhatsApp.
- Tokens del LLM.
- Infraestructura (marginal; mismo Railway/VPS).
- Número del operador.
- Tiempo de desarrollo y mantenimiento.

**Ejemplo de presupuesto mensual inicial:**

- 5.000 mensajes de servicio: ~11.782 COP.
- 1.000 plantillas de marketing: ~46.023 COP.
- LLM: medir con el proveedor; definir tope por conversación.
- Número: según operador.

El costo de Meta es bajo; el costo real es el desarrollo, el mantenimiento y el tiempo humano.

---

## 10. Riesgos

| Riesgo | Mitigación |
|---|---|
| No tener empresa registrada | Mantener MVP manual; registrar empresa antes de 3D. |
| Verificación de Meta tarda | Iniciar temprano; operar no verificado con límites. |
| Número activo en WhatsApp | Usar número dedicado o migrar con Embedded Signup. |
| Plantillas rechazadas | Revisar guías; mantener lenguaje claro y no promocional en utilidad. |
| Calidad baja | No hacer spam; opt-in; medir bloqueos; pausar marketing. |
| Costos de LLM | Tope por conversación; modelo económico; resumen de contexto. |
| Alucinaciones | Tools obligatorias; no inventar; handoff si falta dato. |
| Cierre automático riesgoso | Umbral de ticket; humano para casos altos. |
| Wompi sin empresa | No integrar hasta tener RUT y vinculación. |
| Concurrencia de pagos | Webhooks idempotentes, pruebas de pago duplicado y última unidad. |
| Privacidad | Política de datos, retención, acceso restringido y opt-in. |

---

## 11. Criterios de activación

| Fase | Señal |
|---|---|
| 3A | 20–30 conversaciones/día; WhatsApp manual pierde mensajes; se necesitan plantillas o varias personas. |
| 3B | 3A estable; 50+ conversaciones/semana; preguntas repetitivas; catálogo estable. |
| 3C | 3B con >80% de sugerencias aprobadas; <1% alucinaciones; handoff probado. |
| 3D | Empresa registrada; Wompi aprobado; webhooks y concurrencia probados; 3C estable. |

Si no se cumple la señal, no se implementa. Se queda documentado.

---

## 12. Criterios de aceptación de la Fase 3

1. El webhook verifica firma y token.
2. Los mensajes se guardan con `wamid` único.
3. La bandeja humana muestra conversaciones y permite responder.
4. El opt-in y opt-out quedan registrados con fuente y fecha.
5. Las plantillas se envían solo si están aprobadas.
6. El agente no responde fuera de la ventana de 24 h sin plantilla.
7. El copiloto no envía sin aprobación humana.
8. El agente no inventa precios ni stock.
9. El handoff genera resumen y pausa el bot.
10. El costo por conversación se registra.
11. Wompi se integra solo después de empresa registrada y pruebas de concurrencia.
12. El MVP actual sigue funcionando sin esta fase.

---

## 13. Fuentes

- [WhatsApp Business Platform Pricing](https://developers.facebook.com/docs/whatsapp/pricing)
- [WhatsApp Business Platform Pricing (calculadora)](https://business.whatsapp.com/products/platform-pricing)
- [Cloud API Get Started](https://developers.facebook.com/docs/whatsapp/cloud-api/get-started)
- [Business phone numbers](https://developers.facebook.com/documentation/business-messaging/whatsapp/business-phone-numbers/phone-numbers)
- [Messaging limits](https://developers.facebook.com/documentation/business-messaging/whatsapp/messaging-limits)
- [Get opt-in](https://developers.facebook.com/documentation/business-messaging/whatsapp/getting-opt-in)
- [Templates](https://developers.facebook.com/documentation/business-messaging/whatsapp/templates/overview)
- [Send messages](https://developers.facebook.com/documentation/business-messaging/whatsapp/messages/send-messages)
- [Webhooks](https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/overview)

> Las tarifas y requisitos pueden cambiar. Verificar la documentación oficial antes de implementar.
