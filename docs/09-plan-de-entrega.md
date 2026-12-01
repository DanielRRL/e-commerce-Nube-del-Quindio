# 09 — Plan de entrega

**Proyecto:** Nube Quindío  
**Documento:** nodos de implementación, criterios de aceptación y fases  
**Versión:** 1.0

---

## 1. Enfoque

El proyecto se implementa en **nodos pequeños y verificables**. Cada nodo debe dejar algo que se pueda probar y, si es necesario, usar.

No se implementa todo el backend antes del frontend ni viceversa. Cada nodo atraviesa la rebanada vertical que necesita.

**Estimación total:** 23–30 días de trabajo efectivo para una persona, con contenido y fotos disponibles.

---

## 2. Nodos

### N0 — Fundación

**Objetivo:** repo listo para construir.

**Alcance:**

- Estructura `backend/`, `frontend/`, `docs/`.
- Docker Compose con PostgreSQL.
- Go module, configuración, `cmd/api`, health check.
- Next.js con Tailwind, layout base y home vacía.
- Migraciones iniciales.
- `.env.example`.
- CI con `go vet`, `go test`, `npm run build`.
- `README.md` y `AGENTS.md`.

**Criterio de aceptación:**

- `docker compose up -d db` levanta PostgreSQL.
- `go run ./cmd/api` responde `/api/v1/health`.
- `npm run dev` muestra la home.
- Las migraciones corren sin error.
- El build de CI pasa.

**Estimación:** 1–2 días.

---

### N1 — Catálogo público

**Objetivo:** una tienda navegable y compartible.

**Alcance:**

- Tablas `categories`, `products`, `product_variants`, `product_images`, `bundle_components`.
- API pública de categorías, productos y detalle.
- Home, `/productos`, `/categoria/[slug]`, `/producto/[slug]`.
- Selector de variante con precio, stock, imagen y SKU.
- Filtros y búsqueda.
- Imágenes desde Google Drive con proxy/caché.
- SEO: metadata, Open Graph, JSON-LD, sitemap, robots.
- Página 404.

**Criterio de aceptación:**

- Un producto activo con variantes aparece en el catálogo.
- El selector actualiza precio, stock e imagen sin recargar.
- La imagen de Drive se ve con `srcSet` y placeholder.
- Compartir el producto en WhatsApp muestra preview.
- Lighthouse SEO > 95.

**Estimación:** 4–5 días.

---

### N2 — Admin de catálogo

**Objetivo:** el propietario administra el catálogo sin SQL.

**Alcance:**

- `admin_users`, `admin_sessions`.
- Login/logout, cookie segura, rate limit.
- Dashboard inicial.
- CRUD de categorías, productos y variantes.
- Gestión de imágenes por enlace de Drive, alt, variante y orden.
- Validación de imágenes.
- Configuración de tienda.
- Cambio de contraseña.

**Criterio de aceptación:**

- El admin inicia sesión y ve el panel.
- Crea un producto con variantes y fotos desde Drive.
- Publica el producto y se ve en la tienda.
- Una imagen privada se rechaza con mensaje claro.
- No hay registro público ni JWT en `localStorage`.

**Estimación:** 4–5 días.

---

### N3 — Inventario y combos

**Objetivo:** stock confiable y combos que descuentan componentes.

**Alcance:**

- `inventory_movements`.
- Ajustes de stock con motivo.
- Stock bajo y agotado.
- CRUD de componentes de combo por variante.
- Cálculo de disponibilidad de combo.
- Ahorro del combo.
- Logística derivada de componentes.
- Historial de movimientos.

**Criterio de aceptación:**

- Todo cambio de stock genera movimiento.
- No se puede editar stock directamente.
- Un combo con componentes 8/3 muestra 3 disponibles.
- Cambiar componentes del combo no altera pedidos históricos.
- El admin ve stock bajo en el dashboard.

**Estimación:** 3–4 días.

---

### N4 — Logística y checkout

**Objetivo:** un cliente puede crear un pedido y cerrarlo por WhatsApp.

**Alcance:**

- `delivery_zones`.
- CRUD de zonas.
- Cotización por zona, recargo y envío gratis.
- Carrito persistente.
- Checkout invitado.
- Creación transaccional de pedido.
- Snapshot de ítems y componentes.
- `idempotency_key`.
- Página de confirmación con token.
- Enlace de WhatsApp.
- Honeypot y rate limit.

**Criterio de aceptación:**

- El checkout calcula envío al elegir municipio.
- El pedido existe en PostgreSQL antes de abrir WhatsApp.
- El total coincide con la cotización.
- Un municipio no configurado ofrece WhatsApp y no crea pedido.
- Un doble clic no crea dos pedidos.

**Estimación:** 4–5 días.

---

### N5 — Pedidos y confirmación

**Objetivo:** operar pedidos y descontar stock correctamente.

**Alcance:**

- Lista y detalle de pedidos.
- Filtros y búsqueda.
- Cambio de estado.
- Confirmación transaccional con bloqueo y descuento.
- Cancelación con devolución de stock.
- Estado de pago y referencia.
- Notas internas.
- Edición de datos de entrega.
- Historial de estados.
- Exportación CSV.
- Dashboard con métricas.

**Criterio de aceptación:**

- Confirmar descuenta stock de productos y componentes.
- Dos pedidos por la última unidad: uno confirma, el otro 409, stock final 0.
- Cancelar un pedido confirmado devuelve stock una sola vez.
- El timeline muestra los cambios.
- El CSV se abre correctamente.

**Estimación:** 4–5 días.

---

### N6 — Marketing, QA y lanzamiento

**Objetivo:** lanzar y operar.

**Alcance:**

- Página `/envios`.
- Guía de medidas.
- FAQ.
- Privacidad, términos, garantía.
- Consentimiento de cookies.
- Meta Pixel y UTM.
- Google Search Console.
- Google Business Profile.
- Backups y restauración.
- Pruebas end-to-end.
- Despliegue Railway o VPS.
- Checklist de lanzamiento.

**Criterio de aceptación:**

- Pedido real de punta a punta.
- Preview social correcta.
- Sitemap enviado.
- Backup probado.
- El propietario completa una operación diaria sin ayuda.
- No hay errores 500 en el flujo principal.

**Estimación:** 3–4 días.

---

## 3. Resumen de tiempos

| Nodo | Días |
|---|---:|
| N0 Fundación | 1–2 |
| N1 Catálogo público | 4–5 |
| N2 Admin catálogo | 4–5 |
| N3 Inventario y combos | 3–4 |
| N4 Logística y checkout | 4–5 |
| N5 Pedidos y confirmación | 4–5 |
| N6 Marketing y lanzamiento | 3–4 |
| **Total** | **23–30 días** |

Con dedicación parcial, el calendario real puede ser 5–8 semanas. La estimación asume fotos, textos y tarifas listos.

---

## 4. Fase 2

Solo después de validar ventas y operación:

1. **Wompi:** PSE, Nequi, tarjetas.
2. **Webhooks idempotentes:** `payment_events` con `provider_event_id` único.
3. **Reservas de stock:** `stock_reservations` con vencimiento al iniciar pago.
4. **Emails transaccionales:** confirmación y seguimiento.
5. **S3/R2/Cloudinary:** migrar imágenes si Drive deja de ser suficiente.
6. **Reseñas:** Google Reviews o tabla propia.
7. **Cupones:** solo si el negocio los necesita.
8. **Cuentas de cliente:** solo si mejora la recompra.
9. **Facturación electrónica:** integración con proveedor.
10. **WhatsApp Cloud API:** automatizaciones.
11. **Reportes:** ventas por producto, margen, conversión.
12. **Roles:** vendedor, bodega, domiciliario.

Nada de esto se implementa en el MVP.

---

## 5. Riesgos del plan

| Riesgo | Mitigación |
|---|---|
| Fotos y textos tardan | Empezar con 10–15 SKU; usar la guía de imágenes. |
| Tarifas de envío indefinidas | Configurar zonas en N4 y validar con el propietario. |
| Drive falla o cambia | Proxy con caché; migración documentada. |
| Admin no adopta el panel | Diseño simple, capacitación y manual de operación. |
| Scope creep | Lista de “no hacer” y revisión de cada nodo. |
| Concurrencia de stock | Prueba obligatoria en N5. |
| Legal incompleto | Revisión externa antes del lanzamiento. |
| Deploy mal configurado | Checklist y prueba en producción. |

---

## 6. Estrategia de pruebas

### 6.1 Backend

- Unitarias:
  - normalización de Drive,
  - cálculo de envío,
  - cálculo de totales,
  - disponibilidad de combos,
  - transiciones de estado.
- Integración:
  - crear pedido,
  - confirmar con stock,
  - conflicto 409,
  - cancelar y devolver stock,
  - imágenes de Drive (mock HTTP),
  - idempotencia.

### 6.2 Frontend

- `npm run build`.
- Prueba manual de:
  - home,
  - catálogo,
  - producto,
  - carrito,
  - checkout,
  - confirmación,
  - admin.
- Lighthouse en móvil.

### 6.3 Datos

- Seed de categorías, zonas y settings.
- Producto de prueba con 3 variantes.
- Combo de prueba con 3 componentes.
- Pedido de prueba.

### 6.4 Concurrencia

Prueba obligatoria:

1. Crear dos pedidos para la última unidad.
2. Confirmar ambos en paralelo.
3. Verificar:
   - uno responde 200,
   - uno responde 409,
   - stock final 0,
   - no hay stock negativo.

---

## 7. Despliegue

### 7.1 Railway

1. Crear PostgreSQL.
2. Crear servicio `api` con Dockerfile y volumen `/data`.
3. Crear servicio `web` con Dockerfile.
4. Configurar variables.
5. Dominio personalizado en `web`.
6. Verificar `/api/v1/health` y `/media/drive/...`.
7. Ejecutar migraciones.
8. Crear admin.
9. Probar pedido real.

### 7.2 VPS

1. Docker Compose.
2. Caddy/Nginx con TLS.
3. Volúmenes para PostgreSQL y caché.
4. Backups con cron.
5. Firewall.
6. Monitoreo.

### 7.3 Post-deploy

- [ ] Health check.
- [ ] Admin login.
- [ ] Producto con imagen Drive.
- [ ] Checkout completo.
- [ ] WhatsApp.
- [ ] Sitemap.
- [ ] Backup.
- [ ] Logs sin PII.

---

## 8. Definition of Done

Un nodo está terminado cuando:

- Cumple sus criterios de aceptación.
- Tiene validación server-side.
- Tiene manejo de errores y estados vacíos.
- Funciona en móvil y escritorio.
- Pasa `go test ./...`, `go vet ./...`, `npm run lint` y `npm run build`.
- No rompe stock, precios ni pedidos históricos.
- Actualiza docs si cambió un contrato.
- No agrega infraestructura innecesaria.

---

## 9. Orden recomendado de trabajo

```text
N0 → N1 → N2 → N3 → N4 → N5 → N6
```

Se puede paralelizar:

- Diseño de marca y contenido mientras se hace N0/N1.
- Fotos de producto mientras se hace N2.
- Textos legales mientras se hace N4.
- Google Business Profile mientras se hace N6.

No se recomienda empezar por la pasarela de pagos. El negocio puede vender por WhatsApp desde N4.
