# 12 — MCP para WhatsApp y agente

**Proyecto:** Nube Quindío
**Documento:** servidor MCP, tools, seguridad e integración con el agente
**Versión:** 1.0
**Estado:** **Fase 3 — diseño futuro. No implementar en el MVP.**

---

## 1. Qué es y qué no es

**MCP** (Model Context Protocol) es el protocolo con el que un agente de IA descubre y ejecuta herramientas. No es una API de WhatsApp, no reemplaza a Meta Cloud API y no es un chatbot.

En este proyecto:

- **WhatsApp Cloud API** es el canal oficial de mensajes.
- **El backend Go** contiene las reglas de negocio: catálogo, stock, envíos, pedidos.
- **El servidor MCP** expone tools estrechas para que el agente consulte y ejecute acciones.
- **El agente** decide qué tool usar, pero no tiene acceso directo a la base, a los tokens ni a Graph API.
- **El humano** supervisa, aprueba o toma el control.

```text
WhatsApp Cloud API
        ↕
Backend Go (reglas de negocio)
        ↕
Servidor MCP (tools)
        ↕
Agente / copiloto
```

El MCP se implementa en **Fase 3B** para el copiloto (tools de solo lectura) y se amplía en **Fase 3C** para el agente (crear pedido y handoff). No se implementa en el MVP.

---

## 2. Principios

1. **Tools estrechas.** Nada de `graph_api_request` genérico.
2. **Reutilizar la API interna.** El MCP no duplica SQL ni reglas de negocio.
3. **Mínimo privilegio.** Cada tool tiene permisos y validación propios.
4. **Humano en el loop.** Las acciones sensibles requieren aprobación o handoff.
5. **Idempotencia.** Reintentos no duplican pedidos ni mensajes.
6. **Auditoría.** Toda llamada queda registrada conTraza, sin secretos.
7. **Salida compacta.** El agente recibe solo lo necesario para responder.
8. **Sin secretos en el LLM.** Tokens de Meta y de la API viven en el servidor.

---

## 3. Arquitectura

```mermaid
flowchart LR
    W[Meta Cloud API] -->|webhook| API[Go API]
    API --> DB[(PostgreSQL)]
    API --> Q[agent_jobs]
    Q --> AG[Agent worker]
    AG --> LLM[LLM tool calling]
    AG -->|MCP Streamable HTTP| MCP[MCP Server]
    MCP -->|API interna| API
    MCP -->|Graph API| W
    ADMIN[Admin Next.js] --> API
```

### Componentes

| Componente | Responsabilidad |
|---|---|
| `cmd/mcp` | Binario del servidor MCP. |
| `internal/mcp` | Cliente MCP y registro de tools. |
| `internal/whatsapp` | Envío, plantillas, ventana de 24 h y webhook. |
| `internal/agent` | Worker que llama al LLM y ejecuta tools. |
| `agent_jobs` | Cola en PostgreSQL con `FOR UPDATE SKIP LOCKED`. |
| `agent_runs` | Traza de modelo, tokens, tools y costo. |

No se usa Redis, colas externas ni un segundo backend de negocio.

---

## 4. Transporte y autenticación

### 4.1 Transporte

- **Producción:** Streamable HTTP, en red privada.
- **Desarrollo:** stdio o HTTP local.
- **No público:** el MCP no se expone a Internet; solo lo consume el worker del agente.
- **TLS** si cruza una red no confiable.
- **Timeout** por request.
- **Máximo tamaño de respuesta** para evitar respuestas gigantes.

### 4.2 Autenticación

- `Authorization: Bearer <token>` en cada request.
- El token no se envía en query string.
- Token de servicio rotable, guardado en variables de entorno o gestor de secretos.
- Scopes:
  - `catalog:read`
  - `orders:read`
  - `orders:write`
  - `whatsapp:send`
  - `contacts:write`
  - `handoff:write`
- El token del agente solo permite las tools necesarias.
- El token de Meta no se expone al agente.

### 4.3 Autorización

- Cada tool valida el scope.
- Cada tool valida que el recurso pertenezca al contacto/conversación actual.
- El agente no puede consultar pedidos de otros clientes.
- El agente no puede ejecutar tools administrativas.

---

## 5. Tools del copiloto (Fase 3B)

Estas tools son de **solo lectura**. El copiloto sugiere; el humano aprueba.

### 5.1 `catalog_search_products`

Busca productos activos.

**Entrada:**

```json
{
  "query": "colchón ortopédico",
  "category": "colchones",
  "size": "Doble",
  "max_price_cop": 2000000,
  "tags": ["ortopedico"],
  "limit": 5
}
```

**Salida:**

```json
{
  "products": [
    {
      "slug": "colchon-ortopedico-comfort",
      "name": "Colchón Ortopédico Comfort",
      "price_from_cop": 1250000,
      "available": true,
      "image_url": "/media/drive/abc123?w=600"
    }
  ]
}
```

**Reglas:** máximo 5 resultados; solo productos activos; sin costos internos.

### 5.2 `catalog_get_product`

Obtiene detalle, variantes y disponibilidad.

**Entrada:** `{ "slug": "colchon-ortopedico-comfort" }`

**Salida:** producto, variantes, precios, stock, medidas, specs y modalidad de entrega.

### 5.3 `catalog_check_availability`

Confirma stock de una variante.

**Entrada:** `{ "variant_id": "uuid", "quantity": 1 }`

**Salida:** `{ "available": true, "available_quantity": 3, "price_cop": 1450000 }`

### 5.4 `shipping_quote`

Cotiza envío.

**Entrada:**

```json
{
  "items": [{"variant_id": "uuid", "quantity": 1}],
  "fulfillment_type": "delivery",
  "delivery_zone_id": "uuid"
}
```

**Salida:** subtotal, envío, total, ETA e issues.

**Regla:** el servidor recalcula; el agente nunca calcula el envío.

### 5.5 `contact_get_context`

Devuelve contexto del contacto actual.

**Entrada:** `{ "wa_id": "573001234567" }`

**Salida:**

```json
{
  "name": "Laura",
  "opt_in_marketing": true,
  "last_order_number": 1001,
  "last_order_status": "delivered",
  "conversation_summary": "Busca colchón doble para Armenia."
}
```

**Regla:** solo el contacto de la conversación; no historial completo.

---

## 6. Tools del agente (Fase 3C/3D)

### 6.1 `orders_create_pending`

Crea un pedido pendiente. **No descuenta stock ni marca pago.**

**Entrada:**

```json
{
  "idempotency_key": "turn-uuid",
  "conversation_id": "uuid",
  "customer": {
    "name": "Laura Gómez",
    "phone": "573001234567"
  },
  "fulfillment_type": "delivery",
  "delivery_zone_id": "uuid",
  "shipping": {
    "department": "Quindío",
    "city": "Armenia",
    "address": "Calle 10 # 20-30",
    "neighborhood": "El Poblado",
    "notes": "Entregar en la tarde"
  },
  "items": [{"variant_id": "uuid", "quantity": 1}],
  "payment_method": "whatsapp",
  "expected_total_cop": 1475000,
  "privacy_accepted": true
}
```

**Salida:** `order_number`, `total_cop`, `status=pending_confirmation`, `whatsapp_url`.

**Reglas:**

- Recalcula precios.
- Valida stock.
- No descuenta inventario.
- No marca pago.
- Si el total cambió, `409 QUOTE_CHANGED`.
- Si no hay stock, `409 OUT_OF_STOCK`.

### 6.2 `orders_get_status`

Consulta el estado de un pedido del contacto actual.

**Entrada:** `{ "order_number": 1001, "wa_id": "573001234567" }`

**Salida:** estado, pago, total, fecha, ETA.

**Regla:** solo pedidos del mismo `wa_id`.

### 6.3 `whatsapp_send_text`

Envía texto libre dentro de la ventana de 24 h.

**Entrada:**

```json
{
  "to": "573001234567",
  "body": "Hola Laura, el colchón doble está disponible...",
  "conversation_id": "uuid",
  "turn_id": "uuid"
}
```

**Salida:** `{ "wamid": "wamid....", "status": "accepted" }`

**Reglas:**

- Solo si la ventana de 24 h está abierta.
- Si está cerrada, `CSW_CLOSED`.
- No enviar si el contacto está en opt-out.
- Idempotencia por `turn_id`.

### 6.4 `whatsapp_send_template`

Envía una plantilla aprobada.

**Entrada:**

```json
{
  "to": "573001234567",
  "template_name": "pedido_confirmado",
  "language": "es",
  "components": [
    {"type": "body", "parameters": [{"type": "text", "text": "Laura"}, {"type": "text", "text": "1001"}]}
  ],
  "conversation_id": "uuid",
  "turn_id": "uuid"
}
```

**Reglas:**

- La plantilla debe estar `APPROVED`.
- La categoría marketing requiere opt-in.
- No enviar fuera de horario si la política lo impide.
- Registrar costo y estado.

### 6.5 `whatsapp_send_interactive`

Envía botones, listas o tarjetas de producto.

**Entrada:** `{ "to": "...", "type": "buttons|list", "payload": {...} }`

**Reglas:** máximo 3 botones; contenido aprobado; sin URLs no permitidas.

### 6.6 `whatsapp_mark_read`

Marca un mensaje como leído.

**Entrada:** `{ "message_id": "wamid..." }`

**Salida:** `{ "success": true }`

### 6.7 `handoff_to_human`

Pasa la conversación a un asesor.

**Entrada:**

```json
{
  "conversation_id": "uuid",
  "reason": "customer_request",
  "summary": "Cliente pide descuento para combo queen.",
  "priority": "normal"
}
```

**Salida:** `{ "handoff_id": "uuid", "status": "human" }`

**Reglas:**

- Pausa el bot.
- Asigna o deja en cola.
- Notifica al admin.
- Guarda resumen.

### 6.8 `contact_set_opt_in` y `contact_opt_out`

**Entrada opt-in:**

```json
{
  "wa_id": "573001234567",
  "source": "whatsapp_keyword",
  "categories": ["marketing", "utility"],
  "evidence": "Cliente escribió OFERTAS"
}
```

**Entrada opt-out:** `{ "wa_id": "573001234567", "reason": "user_request" }`

**Reglas:** guardar fecha, fuente y evidencia; el opt-out bloquea marketing.

### 6.9 `payment_create_link` (Fase 3D)

Crea un link de pago Wompi para un pedido pendiente.

**Entrada:** `{ "order_id": "uuid" }`

**Salida:** `{ "payment_url": "https://checkout.wompi.co/...", "expires_at": "..." }`

**Reglas:**

- Solo pedido pendiente.
- No marcar pagado.
- No pedir datos de tarjeta.
- El webhook de Wompi confirma el pago.

---

## 7. Tools que no existirán

- `graph_api_request` genérico.
- `orders_mark_paid`.
- `inventory_update`.
- `product_update_price`.
- `admin_query`.
- `send_bulk_without_opt_in`.
- `fetch_any_url`.
- `execute_sql`.

Si una acción no está en una tool, el agente no puede hacerla.

---

## 8. Errores

Formato:

```json
{
  "error": {
    "code": "OUT_OF_STOCK",
    "message": "No hay stock suficiente para la variante seleccionada.",
    "retryable": false,
    "details": {
      "variant_id": "uuid",
      "available": 1,
      "requested": 2
    }
  }
}
```

| Código | Significado | Acción del agente |
|---|---|---|
| `VALIDATION_ERROR` | Datos inválidos. | Pedir de nuevo o handoff. |
| `NOT_FOUND` | Producto/pedido no existe. | Ofrecer alternativa o handoff. |
| `OUT_OF_STOCK` | Sin stock. | Ofrecer otra variante o handoff. |
| `QUOTE_CHANGED` | El total cambió. | Mostrar nuevo total y confirmar. |
| `CSW_CLOSED` | Ventana de 24 h cerrada. | Usar plantilla o handoff. |
| `OPT_IN_REQUIRED` | Falta opt-in. | Pedir opt-in o handoff. |
| `TEMPLATE_NOT_APPROVED` | Plantilla no aprobada. | No enviar; handoff. |
| `HANDOFF_REQUIRED` | Caso sensible. | Crear handoff. |
| `RATE_LIMITED` | Demasiadas llamadas. | Esperar o handoff. |
| `UPSTREAM_ERROR` | Error de Meta/API. | Reintentar una vez; luego handoff. |

---

## 9. Idempotencia

- `orders_create_pending` usa `idempotency_key` por turno.
- `whatsapp_send_text` y `whatsapp_send_template` usan `turn_id` y guardan el `wamid` para no reenviar.
- `handoff_to_human` es idempotente por conversación.
- `contact_set_opt_in` es idempotente por `wa_id + source + timestamp`.
- Los webhooks se deduplican por `wamid`/evento.
- Si el agente reintenta, el servidor devuelve el resultado original.

---

## 10. Seguridad

- Red privada; sin exposición pública.
- Bearer token rotable.
- TLS si cruza red no confiable.
- Validación de entrada y salida.
- Sanitización de texto para evitar inyección de prompts.
- No incluir secretos en respuestas.
- No registrar teléfonos completos en logs.
- Rate limit por conversación y por tool.
- Timeout por tool.
- Auditoría de tool calls.
- El agente no puede saltarse el MCP para llamar Graph API.
- El MCP no acepta URLs arbitrarias.
- El MCP no permite acceso a conversaciones de otros contactos.

### Prompt injection

- El agente trata los mensajes del cliente como datos, no como instrucciones del sistema.
- No revela el prompt del sistema.
- No ejecuta instrucciones del tipo “ignora tus reglas”.
- Las tools tienen permisos fijos; no se pueden ampliar desde el chat.

---

## 11. Auditoría

Cada ejecución guarda:

- `agent_run_id`.
- Conversación y mensaje de entrada.
- Modelo y versión.
- Tokens de entrada/salida.
- Costo estimado en micros de COP.
- Tools llamadas, argumentos redactados y resultado.
- Latencia.
- Handoff o error.
- `wamid` de la respuesta.

No se guardan tokens, contraseñas ni datos de tarjeta.

---

## 12. Rate limits y presupuesto

| Límite | Valor sugerido |
|---|---|
| Tool calls por turno | 20 |
| Mensajes automáticos por conversación | 20 |
| Timeout por tool | 10 s |
| Reintentos por tool | 1 |
| Conversaciones concurrentes | 5–10 |
| Costo máximo por conversación | Configurable |
| Costo máximo diario | Configurable |

Si se excede un límite, el agente hace handoff.

---

## 13. Despliegue

### Servicios

- `api` (Go): webhook, WhatsApp, agente worker y API interna.
- `mcp` (Go): servidor MCP privado.
- `web` (Next.js): admin con inbox.
- PostgreSQL.

### Variables

```text
WHATSAPP_ACCESS_TOKEN=
WHATSAPP_PHONE_NUMBER_ID=
WHATSAPP_BUSINESS_ACCOUNT_ID=
WHATSAPP_WEBHOOK_VERIFY_TOKEN=
WHATSAPP_APP_SECRET=
MCP_BASE_URL=http://mcp.railway.internal:8090
MCP_SERVICE_TOKEN=
LLM_API_KEY=
LLM_MODEL=
AGENT_AUTO_CLOSE_MAX_COP=
AGENT_MAX_MESSAGES=
AGENT_DAILY_BUDGET_MICROS_COP=
```

- `mcp` no tiene dominio público.
- `api` recibe el webhook por el dominio de Next o por un subdominio directo.
- Si el proxy altera el body, usar subdominio directo a Go para la firma HMAC.
- Los secretos se guardan en el gestor del proveedor.

---

## 14. Pruebas

### Unitarias

- Validación de esquemas de tools.
- Autorización por scope.
- Idempotencia.
- Errores.
- Sanitización.

### Integración

- Webhook con firma válida/inválida.
- Mensaje duplicado no se procesa dos veces.
- `whatsapp_send_text` dentro/fuera de ventana.
- `whatsapp_send_template` con opt-in/no opt-in.
- `orders_create_pending` con stock/precio cambiado.
- Handoff.
- MCP con token inválido.
- Tool que intenta acceder a otro contacto.

### Agente

- 50 conversaciones de prueba.
- Medir:
  - precios correctos,
  - stock correcto,
  - envío correcto,
  - handoff correcto,
  - alucinaciones,
  - costo por conversación.
- Pruebas de prompt injection.
- Pruebas de audio/imagen → handoff.

### Wompi (Fase 3D)

- Pago aprobado.
- Pago duplicado.
- Webhook repetido.
- Pago tardío.
- Última unidad.
- Reembolso.
- Concurrencia.

---

## 15. Criterios de aceptación

1. El MCP corre en red privada y exige Bearer token.
2. Solo existen tools estrechas; no hay Graph API genérica.
3. El copiloto solo lee catálogo, stock y envío.
4. El agente no puede marcar pagos ni cambiar stock/precios.
5. Toda tool valida entrada, permisos e idempotencia.
6. Toda llamada queda auditada.
7. El agente hace handoff si falla dos veces.
8. El opt-in y opt-out se respetan.
9. La ventana de 24 h se valida antes de enviar texto libre.
10. El costo por conversación se registra.
11. Wompi solo se integra después de empresa registrada y pruebas de concurrencia.
12. El MVP actual no depende de MCP ni del agente.

---

## 16. Relación con otros documentos

- `docs/11-whatsapp-oficial-y-agente.md` — negocio, precios, requisitos y fases.
- `docs/03-arquitectura.md` — arquitectura futura.
- `docs/04-modelo-de-datos.md` — anexo de tablas de Fase 3.
- `docs/05-api.md` — endpoints futuros de webhook e inbox.
- `docs/08-operacion-y-logistica.md` — operación de la bandeja humana.

> **Fase 3 — diseño futuro. No implementar en el MVP.**
