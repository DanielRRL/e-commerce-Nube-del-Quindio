# 13 — UX, flujos y wireframes del frontend

**Proyecto:** Nube Quindío  
**Documento:** arquitectura de experiencia, flujos, wireframes y responsive  
**Versión:** 1.0  
**Fase:** UX previa a la implementación de páginas F1/F2

---

## 1. Objetivo

Definir cómo se siente y cómo se recorre Nube Quindío antes de escribir la UI definitiva.

La experiencia debe ser:

- mobile-first,
- cálida y local,
- rápida,
- clara con medidas y precios,
- sin fricción para comprar o preguntar por WhatsApp,
- fácil de operar desde el celular por el dueño.

La identidad visual ya está definida:

- **Fraunces** para títulos y marca.
- **Nunito Sans** para cuerpo, navegación, precios y botones.
- Paleta cafetera: crema, bosque, salvia, ladrillo, mostaza, arena y café.
- Rojo principal: **ladrillo `#8E3B2F`**, no rojo intenso.
- Mustaza solo para sellos/ofertas con texto café.

---

## 2. Principios UX

1. **Una decisión por pantalla.** El cliente no debe pensar en variantes, envío y pago al mismo tiempo.
2. **La medida primero.** En descanso, la medida es la decisión más importante.
3. **Precio sin sorpresas.** El precio cambia por variante; se muestra claro y con envío calculado antes de pagar.
4. **WhatsApp siempre cerca, nunca invasivo.** Botón contextual, sin auto-abrir.
5. **No obligar a crear cuenta.** Checkout invitado.
6. **Tocar una vez.** Botones de 44 px mínimo, pills de medida cómodas.
7. **El admin también es móvil.** Pedidos y stock se operan desde el celular.
8. **Estados honestos.** “Bajo pedido”, “Agotado”, “Últimas 3 unidades”, “Envío por confirmar”.

---

## 3. Personas y trabajos

### 3.1 Cliente desde redes

- Llega desde Instagram/TikTok.
- Está en el celular.
- Quiere ver si hay su medida, cuánto cuesta y si entrega en su municipio.
- Puede comprar directo o preguntar.

**Trabajo:** “Encuentra mi medida, confirma disponibilidad y déjame comprar sin enredos.”

### 3.2 Pareja amoblando

- Compara colchón + base.
- Le importa el combo, la entrega y el armado.
- Quiere saber si la base es entera o dividida.

**Trabajo:** “Arma un combo que quepa en mi habitación y llegue a mi casa.”

### 3.3 Propietario

- Revisa pedidos pendientes.
- Confirma stock.
- Coordina entrega.
- Ajusta productos y precios.

**Trabajo:** “Dime qué debo preparar, entregar y cobrar hoy.”

---

## 4. Sitemap

```text
/
├── /productos
├── /categoria/[slug]
├── /producto/[slug]
├── /combos
├── /carrito
├── /checkout
├── /pedido/[number]?token=...
├── /envios
├── /guia-de-medidas
├── /contacto
├── /privacidad
├── /terminos
└── /admin
    ├── /admin/login
    ├── /admin
    ├── /admin/pedidos
    ├── /admin/pedidos/[id]
    ├── /admin/productos
    ├── /admin/productos/nuevo
    ├── /admin/productos/[id]
    ├── /admin/categorias
    ├── /admin/inventario
    ├── /admin/entregas
    └── /admin/configuracion
```

---

## 5. Flujos principales

### 5.1 Compra directa

```mermaid
flowchart LR
    A[Instagram / Google] --> B[Producto]
    B --> C[Elegir medida]
    C --> D[Agregar al carrito]
    D --> E[Carrito]
    E --> F[Checkout]
    F --> G[Elegir municipio]
    G --> H[Cotizar envío]
    H --> I[Crear pedido]
    I --> J[Confirmación]
    J --> K[Enviar por WhatsApp]
```

### 5.2 Compra asistida

```mermaid
flowchart LR
    A[Producto] --> B[Preguntar por WhatsApp]
    B --> C[Asesor responde]
    C --> D[Cliente compra en web o asesor arma pedido]
    D --> E[Pedido pendiente]
    E --> F[Confirmación y entrega]
```

### 5.3 Administrador

```mermaid
flowchart LR
    A[Login] --> B[Dashboard]
    B --> C[Pedidos pendientes]
    C --> D[Confirmar stock]
    D --> E[Preparar]
    E --> F[Listo / en ruta]
    F --> G[Entregado]
    C --> H[Cancelar / devolver stock]
```

### 5.4 Catálogo

```mermaid
flowchart LR
    A[Admin crea producto] --> B[Variantes]
    B --> C[Imágenes Drive]
    C --> D[Stock inicial]
    D --> E[Publicar]
    E --> F[Producto visible]
```

---

## 6. Wireframes

### 6.1 Home

```text
┌──────────────────────────────────────────────┐
│ Anuncio local                                │
│ Logo  Nav  Buscar  WhatsApp  Carrito  Menú   │
├──────────────────────────────────────────────┤
│ Eyebrow                                      │
│ H1 grande: Un descanso bien cafetero.        │
│ Texto corto                                  │
│ [Ver colchones] [Armar mi combo]             │
│ Beneficios rápidos                           │
│                         Ilustración/hero      │
├──────────────────────────────────────────────┤
│ Categorías: Colchones, Bases, Combos, Almohadas│
├──────────────────────────────────────────────┤
│ Combo estrella + beneficios de compra local  │
├──────────────────────────────────────────────┤
│ Encuentra tu medida + tabla                  │
├──────────────────────────────────────────────┤
│ Cobertura local + CTA                        │
├──────────────────────────────────────────────┤
│ FAQ + CTA WhatsApp                           │
└──────────────────────────────────────────────┘
```

**Comportamiento móvil:** hero apilado, categorías 2 columnas, tabla de medidas scroll horizontal si es necesario, CTA final full width.

### 6.2 Catálogo

```text
┌──────────────────────────────────────────────┐
│ Header                                       │
│ H1: Colchones en Armenia                     │
│ Descripción corta                            │
│ [Filtros] [Ordenar]                          │
├───────────────┬──────────────────────────────┤
│ Sidebar       │ Grid de productos            │
│ Medida        │ [foto] [nombre] [desde]      │
│ Firmeza       │ [badges]                     │
│ Núcleo        │                              │
│ Precio        │                              │
│ Etiqueta      │                              │
├───────────────┴──────────────────────────────┤
│ Paginación                                   │
└──────────────────────────────────────────────┘
```

**Móvil:** filtros en drawer, grid 2 columnas, ordenar como select.

**Cada card:**

- imagen 4:5,
- badge combo / en caja / entrega especial,
- nombre,
- “Desde $X”,
- disponibilidad,
- categoría o marca.

### 6.3 Producto

```text
┌──────────────────────────────────────────────┐
│ Breadcrumb                                   │
├───────────────────────┬──────────────────────┤
│ Galería               │ Nombre               │
│ [foto principal]      │ Precio / antes       │
│ [miniaturas]          │ Ahorro               │
│                       │ Medida (pills)       │
│                       │ Configuración/color  │
│                       │ Stock                │
│                       │ [Cantidad] [Agregar] │
│                       │ [Preguntar WhatsApp] │
│                       │ Entrega / armado     │
├───────────────────────┴──────────────────────┤
│ Especificaciones | Descripción | Incluye     │
├──────────────────────────────────────────────┤
│ Relacionados                                 │
└──────────────────────────────────────────────┘
```

**Móvil:** barra inferior sticky con precio y “Agregar”.

**Reglas:**

- Si la variante no está disponible, deshabilitar “Agregar” y mostrar WhatsApp.
- Si es combo, mostrar “Incluye” y ahorro.
- Si requiere armado, mostrar aviso.
- Si es “bajo pedido”, no mostrar stock numérico.

### 6.4 Carrito

```text
┌──────────────────────────────────────────────┐
│ Carrito (n)                                  │
├──────────────────────────────────────────────┤
│ [foto] Nombre / variante / precio            │
│        [- 1 +] [Eliminar]                    │
├──────────────────────────────────────────────┤
│ Subtotal                                     │
│ “El envío se calcula en el checkout”         │
│ [Continuar al checkout]                      │
└──────────────────────────────────────────────┘
```

**Vacío:** ilustración, “Tu carrito está esperando”, CTA catálogo.

### 6.5 Checkout

```text
┌──────────────────────────────────────────────┐
│ Checkout                                     │
├──────────────────────────┬───────────────────┤
│ Nombre                   │ Resumen           │
│ Teléfono                 │ Items             │
│ Email opcional           │ Subtotal          │
│ Domicilio / Recogida     │ Envío             │
│ Municipio                │ Total             │
│ Barrio / Dirección       │ ETA               │
│ Notas                    │                   │
│ Pago                     │                   │
│ [Acepto privacidad]      │                   │
│ [Crear pedido]           │                   │
└──────────────────────────┴───────────────────┘
```

**Reglas:**

- Municipio obligatorio para delivery.
- Al cambiar municipio, cotizar.
- Si no hay cobertura, CTA WhatsApp y no permitir enviar.
- Si cambia el total, mostrar aviso y pedir confirmación.
- No pedir cédula en MVP.
- No pedir tarjeta.

### 6.6 Confirmación

```text
┌──────────────────────────────────────────────┐
│ Pedido #1001 recibido                        │
│ Pendiente de confirmación                    │
├──────────────────────────────────────────────┤
│ Resumen de items                             │
│ Totales                                      │
│ Entrega                                      │
│ [Enviar pedido por WhatsApp]                 │
│ ¿Qué sigue? 1, 2, 3                          │
└──────────────────────────────────────────────┘
```

No abrir WhatsApp automáticamente.

### 6.7 Admin dashboard

```text
┌──────────────┬───────────────────────────────┐
│ Sidebar      │ Dashboard                     │
│ Pedidos      │ [Pendientes] [Hoy] [Mes]      │
│ Productos    │ [Stock bajo]                  │
│ Inventario   │ Últimos pedidos               │
│ Entregas     │                               │
│ Config       │                               │
└──────────────┴───────────────────────────────┘
```

### 6.8 Admin pedido

```text
┌──────────────────────────────────────────────┐
│ #1001 · Pendiente · Pago pendiente           │
│ [Confirmar] [Preparar] [Listo] [Entregado]   │
├──────────────────────────┬───────────────────┤
│ Cliente / entrega        │ Items             │
│ Teléfono                 │ Componentes combo │
│ Dirección                │ Totales           │
│ Notas internas           │ Timeline          │
│ WhatsApp                 │                   │
└──────────────────────────┴───────────────────┘
```

**Confirmar pedido:** diálogo que explique que se descontará stock. Si falla, mostrar qué variante falta.

### 6.9 Admin producto

```text
┌──────────────────────────────────────────────┐
│ Producto / Variantes / Imágenes / SEO        │
├──────────────────────────────────────────────┤
│ General: nombre, categoría, marca, specs     │
│ Variantes: tabla editable                    │
│ Imágenes: Drive URL + alt + orden            │
│ SEO: título, descripción, preview            │
│ [Guardar]                                    │
└──────────────────────────────────────────────┘
```

### 6.10 Admin inventario

```text
┌──────────────────────────────────────────────┐
│ Inventario                                   │
│ [Buscar] [Stock bajo] [Agotados]             │
├──────────────────────────────────────────────┤
│ Producto / SKU / Stock / Umbral / Estado     │
│ [Ajustar] [Historial]                        │
└──────────────────────────────────────────────┘
```

---

## 7. Responsive

### Breakpoints

| Nombre | Ancho | Uso |
|---|---:|---|
| `sm` | 640 px | Móvil grande. |
| `md` | 768 px | Tablet. |
| `lg` | 1024 px | Desktop pequeño. |
| `xl` | 1280 px | Desktop amplio. |

### Reglas por página

- **Home:** hero 1 columna hasta `md`; 2 columnas desde `md`; categorías 2/4.
- **Catálogo:** filtros en drawer hasta `lg`; sidebar desde `lg`.
- **Producto:** 1 columna hasta `lg`; galería/compra 2 columnas desde `lg`.
- **Checkout:** 1 columna hasta `lg`; formulario/resumen 2 columnas desde `lg`.
- **Admin:** sidebar colapsable; tablas convertidas en cards en móvil.
- **Footer:** columnas apiladas hasta `md`.

### Reglas táctiles

- Mínimo 44 × 44 px.
- Espacio de 8 px entre acciones.
- No usar hover como única señal.
- Selects nativos en móvil.
- Inputs con `inputmode` correcto.
- Evitar scroll horizontal no intencional.

---

## 8. Estados

Cada página debe definir:

- **Loading:** skeleton o texto “Cargando…”.
- **Empty:** mensaje claro y CTA.
- **Error:** mensaje humano, reintento y WhatsApp.
- **Success:** confirmación y siguiente paso.
- **Sin stock:** variante deshabilitada y WhatsApp.
- **Bajo pedido:** badge y aviso.
- **Tienda cerrada:** mensaje y WhatsApp.
- **Sin cobertura:** CTA WhatsApp, no checkout.

---

## 9. Componentes UX

### Tienda

- `Header`
- `MobileMenu`
- `CartButton`
- `Footer`
- `ProductCard`
- `ProductGallery`
- `VariantSelector`
- `StockBadge`
- `ShippingBadge`
- `AddToCart`
- `QuantityStepper`
- `CartLine`
- `CartSummary`
- `CheckoutForm`
- `ZoneSelect`
- `OrderSummary`
- `WhatsAppButton`
- `EmptyState`
- `PageHeader`

### Admin

- `AdminSidebar`
- `DataTable`
- `StatusBadge`
- `OrderStatusActions`
- `ConfirmStockDialog`
- `ImageManager`
- `DriveImageInput`
- `VariantEditor`
- `BundleEditor`
- `InventoryAdjust`
- `SettingsForm`

---

## 10. Accesibilidad

- Contraste según `docs/07-frontend-y-ux.md`.
- Foco visible.
- Labels explícitos.
- `aria-live` para errores.
- `alt` en imágenes.
- No depender solo del color.
- Teclado en menús, dialogs y formularios.
- `prefers-reduced-motion`.

---

## 11. SEO y rendimiento UX

- Server Components para lectura.
- `generateMetadata` en producto/categoría.
- Open Graph con imagen misma-origen.
- JSON-LD `Product`, `BreadcrumbList`, `Store`.
- Sitemap dinámico cuando F1 conecte el catálogo.
- Imágenes locales con `next/image`; Drive con `<img srcset>`.
- `next/font` con subset latino.
- Evitar librerías de UI pesadas.
- Fetch `no-store` en catálogo y admin.

---

## 12. Criterios de aceptación UX

1. Un cliente entiende la propuesta en menos de 5 segundos en la home.
2. Encuentra medida y precio en la página de producto sin instrucciones.
3. Puede agregar al carrito y llegar al checkout en menos de 3 pasos.
4. El checkout muestra envío y total antes de crear el pedido.
5. La confirmación explica qué sigue y ofrece WhatsApp.
6. El admin confirma un pedido con advertencia de stock.
7. Todo se usa en 360 px sin scroll horizontal.
8. Los estados vacíos, error y sin stock tienen salida.
9. Los contrastes y focos cumplen AA.
10. La UI no depende de una tercera fuente ni de una librería pesada.

---

## 13. Implementación

- **F0:** sistema visual, layout, home, estructura, assets. Completado.
- **F1:** catálogo, categoría, producto, combos, SEO. Completado.
- **F2:** carrito, checkout, confirmación, WhatsApp. Completado.
- **F3:** admin login, dashboard, catálogo, inventario, pedidos. Completado.
- **F4:** SEO local, analytics, legales, Playwright y pulido. Completado.

Este documento es la referencia para F1/F2 y para la UI final.
