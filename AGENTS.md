# AGENTS.md — Reglas del proyecto Nube Quindío

Este archivo es el punto de entrada para cualquier agente o desarrollador que trabaje en el repositorio.

La documentación está dividida en nodos para que no sea necesario leer todo. **Lee solo el documento relacionado con la tarea.**

---

## 1. Resumen del proyecto

E-commerce local de colchones, bases cama, combos y mobiliario de descanso para Armenia, Quindío y municipios cercanos.

- Venta asistida por WhatsApp manual en el MVP (`wa.me` + WhatsApp Business app).
- WhatsApp Cloud API, agente, MCP y Wompi son Fase 3, no MVP.
- Catálogo pequeño: 10–30 productos, 100–300 variantes.
- Un solo administrador y una sola bodega.
- Español Colombia; una moneda (COP); una sola tienda.
- No es un marketplace, no es multi-tenant, no es una plataforma empresarial.

---

## 2. Stack

- **Backend:** Go 1.26, `net/http`, `pgx/v5`, `goose`, `slog`.
- **Base de datos:** PostgreSQL 18.
- **Frontend:** Next.js 16 App Router, React 19, TypeScript, Tailwind CSS 4.
- **Carrito:** Zustand con `localStorage`.
- **Imágenes:** Google Drive + proxy/caché local en Go. Sin S3 ni Cloudinary.
- **Despliegue:** Railway (recomendado) o VPS con Docker Compose.

No agregar frameworks HTTP (Gin, Echo, Chi), ORM (GORM, Ent, Prisma), GraphQL, Redis, colas, Kubernetes ni microservicios.

---

## 3. Mapa de documentación

| Si vas a… | Lee |
|---|---|
| Entender el negocio y el alcance | `docs/01-vision-y-alcance.md` |
| Implementar o validar una funcionalidad | `docs/02-requisitos.md` |
| Tocar arquitectura, carpetas o despliegue | `docs/03-arquitectura.md` |
| Cambiar tablas, queries o modelos | `docs/04-modelo-de-datos.md` |
| Crear o cambiar endpoints | `docs/05-api.md` |
| Subir, validar o servir imágenes | `docs/06-imagenes-y-medios.md` |
| Tocar páginas, componentes o diseño | `docs/07-frontend-y-ux.md` |
| Cambiar logística, pedidos o backups | `docs/08-operacion-y-logistica.md` |
| Planear entregas o fases | `docs/09-plan-de-entrega.md` |
| Entender una decisión técnica | `docs/10-decisiones-tecnicas.md` |
| WhatsApp oficial, agente o copiloto | `docs/11-whatsapp-oficial-y-agente.md` |
| MCP, tools y seguridad del agente | `docs/12-mcp-whatsapp.md` |
| Entender flujos, wireframes y criterios UX | `docs/13-frontend-ux-wireframes.md` |
| Revisar QA del frontend | `docs/14-qa-frontend.md` |

---

## 4. Reglas de arquitectura

1. **Monolito modular.** Un binario Go, una app Next.js, una base PostgreSQL.
2. **Paquetes por feature:** `catalog`, `orders`, `shipping`, `settings`, `admin`, `platform`.
3. **Sin una interfaz por entidad.** No crear repositorios abstractos si solo existe PostgreSQL.
4. **Sin un caso de uso por endpoint.** El servicio del feature contiene la lógica; el handler solo traduce HTTP.
5. **SQL explícito** en `postgres.go`. Sin ORM y sin SQL en handlers.
6. **Transacciones en servicios**, no en handlers.
7. **Dependencias permitidas:** handler → servicio → PostgreSQL. `platform` es infraestructura compartida. No crear ciclos.
8. **Composición manual** en `cmd/api/main.go`. Sin contenedor de dependencias.
9. **No agregar capas** `domain`, `application`, `infrastructure`, `interfaces` si no resuelven un problema real.
10. **No duplicar** `features/` y `components/` en el frontend.

---

## 5. Reglas de datos y dinero

- IDs UUID generados por PostgreSQL.
- Dinero en `BIGINT` de pesos colombianos enteros. **Nunca `float`, `numeric` ni `decimal` para precios.**
- Fechas `TIMESTAMPTZ`. Mostrar en `America/Bogota`.
- `snake_case` en base de datos y API.
- Los pedidos guardan **snapshots** de nombre, SKU, precio y componentes. Los cambios futuros del catálogo no alteran pedidos históricos.
- Los productos y variantes se **archivan**, no se borran si tienen pedidos.
- El stock se materializa en `product_variants.stock_quantity` y se audita en `inventory_movements`.

---

## 6. Regla de inventario

**El pedido no descuenta stock al crearse.**

Flujo obligatorio:

1. Crear pedido en `pending_confirmation` validando disponibilidad.
2. Al confirmar, abrir transacción, bloquear variantes en orden determinista, validar stock, descontar con `UPDATE ... WHERE stock >= cantidad`, registrar movimientos y cambiar a `confirmed`.
3. Si dos pedidos compiten por la última unidad, exactamente uno confirma; el otro recibe `409 OUT_OF_STOCK`.
4. Cancelar después de confirmar devuelve stock una sola vez con movimientos `return`.

No permitir editar `stock_quantity` directamente desde el formulario de variante. Todo cambio debe generar un movimiento.

---

## 7. Regla de imágenes

- **Google Drive es el origen.** No S3, no Cloudinary, no multipart upload en el MVP.
- El administrador pega un enlace de Drive; el backend extrae el `file_id`.
- Formatos aceptados: `/file/d/ID/view`, `/open?id=ID`, `/uc?id=ID`, `/uc?export=view&id=ID`, `/thumbnail?id=ID`.
- La URL canónica es `https://drive.google.com/thumbnail?id=ID&sz=w{tamaño}`.
- El archivo debe estar compartido como **“Cualquier persona con el enlace” → Lector**.
- El backend valida contenido real, tipo `image/*`, tamaño máximo y host permitido antes de guardar.
- Se sirve al público como `/media/drive/{file_id}?w=1600` con caché local en disco.
- Las URLs públicas de imagen deben ser **misma-origen** para que funcionen las previews de WhatsApp/Facebook y el SEO.
- No proxear URLs arbitrarias. Solo `drive.google.com` y `docs.google.com`.
- No guardar binarios en PostgreSQL. Guardar `source_url`, `drive_file_id`, `alt`, `variant_id`, `sort_order`.
- Si se reemplaza el contenido de un archivo manteniendo el mismo ID, hay que refrescar la caché. Preferir subir un archivo nuevo.

Detalle: `docs/06-imagenes-y-medios.md`.

---

## 8. Reglas de frontend

- Server Components para lectura de catálogo, producto, categoría y admin.
- Client Components solo para selector de variante, carrito, checkout, formularios y acciones.
- No usar React Query, Redux ni Axios. `fetch` nativo y un wrapper pequeño.
- Carrito en Zustand con `localStorage`; controlar el hydration mismatch.
- Filtros y paginación en la URL (`searchParams`).
- Formularios controlados; validación con Zod en cliente y validación obligatoria en Go.
- No usar `next/image` para imágenes de Drive; usar `<img>` con `srcSet`, `loading="lazy"` y placeholder.
- No crear un CMS. El admin es el CMS.
- No crear páginas automáticas por ciudad. Una página de cobertura útil y contenido real.

---

## 9. Reglas de seguridad

- Admin único con contraseña `bcrypt` (coste 12).
- Sesión en cookie `HttpOnly`, `Secure` en producción, `SameSite=Lax`, `Path=/`.
- Sesiones en `admin_sessions` con token hasheado; no JWT en `localStorage`.
- Verificar `Origin` en mutaciones administrativas.
- Validar todas las entradas en el servidor.
- Consultas parametrizadas con `pgx`.
- Rate limit en login, creación de pedidos y validación de imágenes.
- Uploads de Drive: solo hosts permitidos, timeout, tamaño máximo, content-type real y `nosniff`.
- No loggear teléfonos, direcciones ni datos personales completos.
- No exponer errores SQL al cliente.

---

## 10. Fase 3 — WhatsApp oficial, agente y MCP

**No implementar en el MVP.** El MVP usa WhatsApp manual (`wa.me` + WhatsApp Business app).

La Fase 3 está documentada, no autorizada:

1. **3A — Canal oficial + bandeja humana.** WhatsApp Cloud API, webhook, plantillas, opt-in y `/admin/conversaciones`. Sin IA.
2. **3B — Copiloto IA.** MCP de solo lectura (catálogo, stock, envío). La IA sugiere; el humano aprueba.
3. **3C — Agente autónomo controlado.** Responde, cotiza y crea pedido pendiente; handoff obligatorio.
4. **3D — Cierre con Wompi.** Solo después de empresa registrada, Wompi aprobado y pruebas de concurrencia.

Reglas:

- No implementar `internal/whatsapp`, `internal/agent`, `cmd/mcp` ni tablas `whatsapp_*`/`agent_*` hasta que la Fase 3 esté aprobada.
- No integrar Wompi hasta tener empresa/RUT, cuenta bancaria y vinculación de comercio.
- No comprar número dedicado ni crear WABA en el MVP.
- El MCP nunca expone un `graph_api_request` genérico.
- El agente nunca confirma pagos, stock ni precios.
- Toda conversación requiere opt-in; el opt-out es inmediato.
- Todo handoff debe quedar auditado.
- Las tarifas de Meta se consultan con fecha y fuente; no se hardcodean.
- Si no hay empresa registrada, la Fase 3A puede operar no verificada con límites (250 destinatarios/24 h), pero no se escala desde ahí.

Detalle: `docs/11-whatsapp-oficial-y-agente.md` y `docs/12-mcp-whatsapp.md`.

---

## 11. No agregar sin una decisión explícita

- Microservicios, Redis, colas, Kafka, Kubernetes.
- ORM, GraphQL, gRPC.
- Cuentas de cliente, login de compradores, fidelización, puntos, cupones, reseñas, blog, wishlist.
- POS, facturación electrónica, múltiples bodegas, múltiples roles.
- Pasarela de pagos en el MVP.
- WhatsApp Cloud API, bandeja de conversaciones, copiloto, agente IA o MCP en el MVP.
- S3, Cloudinary, uploads multipart o biblioteca de medios.
- Motor de volumetría, transportadoras nacionales, optimización de rutas.
- CMS externo, app móvil, multi-idioma, multi-moneda.
- Dependencias nuevas que no resuelvan un problema concreto del MVP.

---

## 12. Comandos previstos

```bash
# Base de datos
docker compose up -d db

# Backend
cd backend
go run ./cmd/api
go test ./...
go vet ./...

# Frontend
cd frontend
npm install
npm run dev
npm run lint
npm run build
```

---

## 13. Definition of Done

Una tarea está terminada cuando:

- Cumple su requisito y criterio de aceptación.
- Tiene validación server-side.
- No rompe stock, precios ni pedidos históricos.
- Funciona en móvil y escritorio.
- Tiene manejo de error y estado vacío.
- Pasa `go test ./...`, `go vet ./...`, `npm run lint` y `npm run build`.
- Actualiza la documentación si cambió un contrato, tabla o flujo.
- No agrega infraestructura o dependencias innecesarias.

---

## 14. Protocolo de implementación del backend

- Antes de codificar: leer `docs/03-arquitectura.md` y `docs/04-modelo-de-datos.md`.
- Usar `codebase-memory-mcp` para buscar símbolos y trazas; no empezar con grep.
- Usar `context7` para documentación de pgx, goose y librerías.
- Usar `gopls` para workspace, diagnósticos, referencias y renombrados.
- Usar `sequential-thinking` para planear bloques no triviales.
- `next-devtools` y `playwright` solo cuando exista frontend.
- Cada endpoint debe tener test de handler (éxito + error principal) y test de servicio/DB.
- Antes de cerrar: `gofmt`, `go vet ./...`, `go test ./...` y `gopls go_diagnostics`.
- Los tests de integración usan `TEST_DATABASE_URL`; si no existe, se saltan.
- No crear interfaces por entidad, ORM, framework de mocks, Redis, testcontainers ni dependencias sin uso.
- No implementar WhatsApp oficial, MCP, agente ni Wompi en el MVP.
- Trabajar en una rama por bloque, commit por cambio lógico, push y merge solo con tests verdes.
- El flujo por bloque ya está aprobado: rama, commits, push, tests y merge a `main`. No pedir confirmación para avanzar al siguiente bloque, salvo que falle un test o haya una decisión de negocio.
