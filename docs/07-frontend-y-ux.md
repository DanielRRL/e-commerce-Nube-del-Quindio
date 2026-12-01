# 07 — Frontend y UX

**Proyecto:** Nube Quindío
**Documento:** arquitectura de frontend, diseño de interfaz y experiencia
**Versión:** 1.0
**Stack:** Next.js 16 App Router, React 19, TypeScript, Tailwind CSS 4

---

## 1. Dirección de diseño

Nube Quindío debe sentirse como una tienda local de descanso: cálida, tranquila, confiable y fácil de usar en el celular.

No debe parecer:

- un marketplace genérico,
- una tienda de lujo inaccesible,
- una plantilla de dropshipping,
- ni una página con exceso de animaciones.

### Principios

1. **Foto primero.** La imagen del producto es el elemento principal.
2. **Medida clara.** El cliente debe entender qué está comprando y cuánto mide.
3. **Precio transparente.** Sin letra pequeña ni cargos sorpresa.
4. **WhatsApp cerca.** Siempre visible, sin interrumpir.
5. **Mobile-first.** La mayoría del tráfico llega desde Instagram/TikTok.
6. **Confianza local.** Dirección, garantía, entrega y asesoría visibles.
7. **Pocos pasos.** Carrito → checkout → confirmación → WhatsApp.

---

## 2. Identidad visual

### 2.1 Marca

- Nombre de trabajo: **Nube Quindío**.
- Tagline: **“Tu descanso, más cerca de casa.”**
- Tono: cercano, claro, tranquilo, sin exageraciones.
- Evitar claims médicos: usar “soporte firme”, “diseñado para”, no “cura el dolor”.

### 2.2 Paleta

| Token | Hex | Uso |
|---|---|---|
| `ink` | `#1F2933` | Texto principal, footer. |
| `cream` | `#FAF7F2` | Fondo principal. |
| `sand` | `#E8DED1` | Bloques, bordes suaves, fondos alternos. |
| `sage` | `#7C8B74` | Acentos, badges, detalles. |
| `terracotta` | `#C26A4A` | CTA principal, precio promocional. |
| `white` | `#FFFFFF` | Tarjetas, formularios. |
| `muted` | `#6B7280` | Texto secundario. |
| `success` | `#2F7D5A` | Disponible, pago confirmado. |
| `warning` | `#B7791F` | Stock bajo, pendiente. |
| `danger` | `#B42318` | Agotado, error, cancelado. |

La paleta debe usarse con moderación. El terracota es el acento de acción; no llenar la página de naranja.

### 2.3 Tipografía

- **Títulos:** Fraunces (serif suave) con `next/font`.
- **Cuerpo:** Inter (sans) con `next/font`.
- Tamaños:
  - H1: 40–56 px desktop, 32–36 px móvil.
  - H2: 28–36 px.
  - H3: 20–24 px.
  - Cuerpo: 16 px; pequeño: 14 px.
  - Precio: 24–32 px, peso 600.

### 2.4 Espaciado y formas

- Grid de 4/8 px.
- Ancho máximo: 1200 px.
- Radio: 12 px para tarjetas, 8 px para inputs, 999 px para pills.
- Sombras sutiles; evitar sombras fuertes.
- Bordes de 1 px en `sand` o `#E5E7EB`.

### 2.5 Fotografía

- Relación 4:5 para producto.
- Fondo neutro o lifestyle real.
- Luz natural.
- Sin texto quemado.
- Sin capturas de WhatsApp.
- Mínimo 3 fotos por producto: frente, detalle, contexto.
- `alt` descriptivo.
- Las imágenes se sirven desde Google Drive con caché local (ver `06-imagenes-y-medios.md`).

### 2.6 Iconografía

- `lucide-react`.
- Trazo 1.5–2 px.
- No usar emojis como iconos de interfaz.

### 2.7 Movimiento

- Transiciones de 150–200 ms.
- Hover sutil.
- Sin parallax, sin animaciones largas.
- Respetar `prefers-reduced-motion`.

---

## 3. Sitemap

```text
/                         Home
/productos                Catálogo completo con filtros
/categoria/[slug]         Categoría
/producto/[slug]          Detalle de producto
/combos                   Combos
/carrito                  Carrito
/checkout                 Checkout invitado
/pedido/[number]          Confirmación con token
/envios                   Cobertura y tarifas
/guia-de-medidas          Guía de medidas
/contacto                 Contacto, mapa y horarios
/privacidad               Política de privacidad
/terminos                 Términos y condiciones
/admin/login              Login admin
/admin                    Dashboard
/admin/pedidos            Pedidos
/admin/pedidos/[id]       Detalle de pedido
/admin/productos          Productos
/admin/productos/nuevo    Crear producto
/admin/productos/[id]     Editar producto
/admin/categorias         Categorías
/admin/inventario         Inventario
/admin/entregas           Zonas de entrega
/admin/configuracion      Configuración
```

---

## 4. Layout de tienda

### 4.1 Header

- Barra de anuncio editable desde settings.
- Logo.
- Navegación: Colchones, Bases, Combos, Almohadas, Contacto.
- Buscador (desktop) o icono de búsqueda (móvil).
- WhatsApp.
- Carrito con contador.
- Menú móvil.

Sticky en desktop y móvil, con sombra suave al hacer scroll.

### 4.2 Footer

- Logo y descripción corta.
- Categorías.
- Enlaces: Envíos, Guía de medidas, Contacto, Privacidad, Términos.
- Datos del negocio: dirección, teléfono, WhatsApp, email, NIT.
- Redes sociales.
- Horario.
- Copyright.

### 4.3 WhatsApp flotante

- Visible en tienda, excepto en checkout (para no distraer).
- Mensaje contextual:
  - En producto: “Hola, me interesa [producto] en [medida]. ¿Está disponible?”
  - En categoría: “Hola, busco un colchón [categoría]. ¿Me asesoras?”
  - En home: “Hola, quiero asesoría para elegir mi colchón.”
- Evento de analytics `Contact` antes de abrir.

---

## 5. Páginas

### 5.1 Home (`/`)

Secciones:

1. **Hero:** imagen lifestyle, título editable, subtítulo, CTA “Ver colchones” y CTA secundario “Armar mi combo”.
2. **Categorías:** tiles tipográficos con nombre, color/textura y enlace (sin imagen obligatoria).
3. **Destacados:** 4–8 productos con precio desde, badge de disponibilidad y envío.
4. **Combo estrella:** imagen, “Incluye”, precio, ahorro y CTA.
5. **Encuentra tu medida:** guía visual Sencillo, Semidoble, Doble, Queen, King.
6. **Beneficios:** entrega local, garantía, asesoría, pago flexible.
7. **Cobertura:** municipios y enlace a `/envios`.
8. **FAQ:** 6 preguntas.
9. **CTA final:** WhatsApp y catálogo.

Debe cargar rápido. La imagen del hero no debe ser un video pesado.

### 5.2 Catálogo (`/productos` y `/categoria/[slug]`)

- H1 con intención local: “Colchones en Armenia y Quindío”.
- Descripción corta.
- Filtros:
  - medida (`size_label`),
  - firmeza,
  - tipo de núcleo,
  - etiqueta,
  - precio,
  - disponibilidad,
  - combos.
- Orden: destacados, precio asc/desc, novedad.
- Grid de 2 columnas en móvil, 3–4 en desktop.
- Paginación con enlaces (SEO).
- Estado vacío con CTA a WhatsApp.
- Filtros en URL para compartir.

### 5.3 Producto (`/producto/[slug]`)

La página más importante.

**Columna izquierda:** galería.
- Imagen principal 4:5.
- Miniaturas.
- Si la variante tiene imagen, se muestra al seleccionarla.
- Placeholder si falla.

**Columna derecha:** compra.
- Nombre.
- Marca.
- Precio y precio anterior.
- Ahorro si aplica.
- Selector de medida/configuración/color.
- Estado de stock: “Disponible”, “Últimas 3 unidades”, “Agotado”, “Bajo pedido”.
- Cantidad.
- CTA “Agregar al carrito”.
- CTA secundario “Preguntar por WhatsApp”.
- Modalidad de entrega: “Enrollado en caja”, “Entrega normal”, “Entrega especial”, “Base dividida”, “Requiere armado”.
- Beneficios: garantía, entrega local, asesoría.
- Acordeón de especificaciones.
- Descripción.
- “Incluye” si es combo.
- Productos relacionados.
- FAQ corta.

**Móvil:** barra sticky inferior con precio y “Agregar al carrito”.

**URL de variante:** `?sku=COL-ORT-140` para enlaces de anuncios. Al cambiar variante, actualizar la URL con `router.replace` sin recargar.

### 5.4 Combos (`/combos`)

- H1 “Combos de descanso”.
- Grid de combos.
- Cada tarjeta: imagen, nombre, “Incluye”, precio, ahorro, disponibilidad.
- CTA al detalle.

### 5.5 Carrito (`/carrito`)

- Líneas con imagen, nombre, variante, precio, cantidad, eliminar.
- Subtotal.
- Aviso: “El envío se calcula en el checkout”.
- CTA “Continuar al checkout”.
- Estado vacío.
- Persistencia en `localStorage`.
- Si un precio cambió, se actualiza al cotizar.

### 5.6 Checkout (`/checkout`)

Una sola pantalla, dos columnas en desktop y una en móvil.

**Formulario:**
- Nombre.
- Teléfono / WhatsApp.
- Email opcional.
- Entrega a domicilio o recogida.
- Departamento/municipio (solo zonas activas).
- Barrio.
- Dirección.
- Notas.
- Método de pago (WhatsApp, transferencia, contraentrega si está activo).
- Aceptación de privacidad.
- Honeypot oculto.

**Resumen:**
- Ítems.
- Subtotal.
- Envío (calculado).
- Total.
- ETA.
- Aviso: “No pagas ahora. Un asesor confirmará disponibilidad y entrega por WhatsApp.”

**Comportamiento:**
- Al cambiar municipio, llamar a `POST /checkout/quote`.
- Mostrar loading y error.
- Si el municipio no está en la lista, mostrar “Cotizar por WhatsApp”.
- Si hay ítems agotados, bloquear el envío.
- Si el total cambió, mostrar nueva cotización y pedir confirmación.
- Al enviar, crear pedido, limpiar carrito y redirigir a `/pedido/{numero}?token=...`.

### 5.7 Confirmación (`/pedido/[number]`)

- “Pedido recibido”.
- Número de pedido.
- Estado: “Pendiente de confirmación”.
- Resumen de ítems.
- Totales.
- Datos de entrega.
- Botón grande “Enviar pedido por WhatsApp”.
- “¿Qué sigue?”: 1) revisamos disponibilidad, 2) confirmamos pago, 3) coordinamos entrega.
- Enlace a catálogo.
- No abrir WhatsApp automáticamente; el clic debe ser del usuario para evitar bloqueos del navegador.

### 5.8 Envíos (`/envios`)

- Cobertura por municipio.
- Tarifa base.
- Recargo por voluminoso.
- Envío gratis desde.
- ETA.
- Condiciones: armado, base dividida, zonas rurales, recogida.
- CTA WhatsApp para municipios no listados.
- Contenido local real, no páginas automáticas por ciudad.

### 5.9 Guía de medidas (`/guia-de-medidas`)

- Tabla:

| Medida | Dimensión aproximada |
|---|---|
| Sencillo | 100 × 190 cm |
| Semidoble | 120 × 190 cm |
| Doble | 140 × 190 cm |
| Queen | 160 × 190 cm |
| King | 200 × 200 cm |

- Recomendaciones por espacio y número de personas.
- Aclaración: las medidas pueden variar por fabricante.
- CTA a productos.

### 5.10 Contacto (`/contacto`)

- WhatsApp, teléfono, email.
- Dirección y horario.
- Mapa embebido.
- Redes.
- CTA “Escribir por WhatsApp”.

### 5.11 Legales (`/privacidad`, `/terminos`)

- Política de privacidad y tratamiento de datos.
- Términos y condiciones.
- Envíos, garantía y retracto.
- Datos del vendedor.
- Fecha de actualización.

### 5.12 404

- Mensaje claro.
- Buscador.
- Enlaces a categorías.
- WhatsApp.

---

## 6. Panel administrativo

### 6.1 Layout

- Sidebar: Dashboard, Pedidos, Productos, Categorías, Inventario, Entregas, Configuración.
- Header con nombre del admin y logout.
- Sin decoración de marca; densidad y claridad.
- Responsive: en móvil, menú colapsable; pedidos y acciones principales usables.

### 6.2 Dashboard

- Pedidos pendientes de confirmación.
- Pedidos de hoy.
- Pedidos del mes.
- Valor de pedidos del mes.
- Stock bajo.
- Últimos pedidos.
- Acciones rápidas: “Ver pedidos”, “Agregar producto”, “Ajustar stock”.

Sin gráficas complejas.

### 6.3 Productos

Lista:
- Buscar por nombre/SKU.
- Filtrar por categoría, estado, combo.
- Ver stock total, variantes, imagen.
- Acciones: editar, ver en tienda, archivar.

Formulario:
- Pestañas: General, Variantes, Imágenes, SEO.
- General: nombre, slug, categoría, marca, descripción corta, descripción, firmeza, núcleo, tags, specs, destacado, estado.
- Variantes: tabla con SKU, medida, precio, stock, estado; editar en panel.
- Imágenes: pegar enlace de Drive, alt, variante, orden, preview.
- SEO: meta title, meta description, preview.
- Combo: toggle “Es combo”; componentes por variante.

### 6.4 Categorías

- Nombre, slug, descripción, orden, activa.
- No borrar si tiene productos activos.

### 6.5 Inventario

- Lista de variantes: producto, SKU, stock, umbral, estado.
- Filtros: stock bajo, agotado, búsqueda.
- Ajustar stock: motivo, cantidad, nota.
- Historial de movimientos.

### 6.6 Pedidos

- Lista con filtros: estado, fecha, búsqueda por número/nombre/teléfono.
- Detalle:
  - Encabezado con número, fecha, estado, pago.
  - Acciones de estado.
  - Datos del cliente.
  - Entrega.
  - Ítems y componentes de combos.
  - Totales.
  - Notas internas.
  - Timeline.
  - Botones de WhatsApp.
  - Exportar CSV.

### 6.7 Entregas

- Tabla de municipios.
- Tarifa base, recargo, envío gratis, ETA, activo.
- Crear/editar.
- No borrar si tiene pedidos; desactivar.

### 6.8 Configuración

- Datos del negocio.
- WhatsApp y redes.
- Hero y anuncio.
- Métodos de pago.
- Tienda abierta/cerrada.
- Cambio de contraseña.

---

## 7. Componentes principales

```text
components/
├── ui/
│   ├── Button.tsx
│   ├── Input.tsx
│   ├── Select.tsx
│   ├── Textarea.tsx
│   ├── Badge.tsx
│   ├── Card.tsx
│   ├── Dialog.tsx
│   ├── Toast.tsx
│   └── Skeleton.tsx
├── store/
│   ├── Header.tsx
│   ├── Footer.tsx
│   ├── WhatsAppButton.tsx
│   ├── ProductCard.tsx
│   ├── ProductGallery.tsx
│   ├── VariantSelector.tsx
│   ├── AddToCart.tsx
│   ├── CartLine.tsx
│   ├── CheckoutForm.tsx
│   └── OrderSummary.tsx
└── admin/
    ├── AdminSidebar.tsx
    ├── DataTable.tsx
    ├── StatusBadge.tsx
    ├── ImageManager.tsx
    ├── DriveImageInput.tsx
    ├── VariantEditor.tsx
    ├── BundleEditor.tsx
    ├── InventoryAdjust.tsx
    ├── OrderStatusActions.tsx
    └── SettingsForm.tsx
```

Sin duplicar `features/` y `components/`.

---

## 8. Estado y datos

- **Server Components:** lectura de catálogo, producto, categoría, combos, páginas legales y admin.
- **Client Components:** selector, galería, carrito, checkout, formularios, acciones.
- **Carrito:** Zustand + `localStorage`, versión de esquema.
- **Filtros:** URL `searchParams`; el servidor consulta la API.
- **Mutaciones admin:** `fetch` + `router.refresh()`.
- **Sin React Query, Redux ni Axios.**
- **Sin estado global** para catálogo ni admin.

### Hydration del carrito

El carrito se hidrata en el cliente. El contador del header se muestra solo después de montar para evitar mismatch. El checkout espera la hidratación antes de leer el carrito.

---

## 9. Imágenes en el frontend

- El API entrega `url`, `url_600`, `url_1200`, `url_1600`.
- Usar `<img>` con `srcSet`, `sizes`, `loading`, `decoding` y `alt`.
- Placeholder local.
- `onError` cambia al placeholder.
- No usar `next/image` para Drive.
- Open Graph usa `url_1200` absoluta.
- La imagen principal usa `fetchPriority="high"`; las demás `lazy`.

---

## 10. SEO

### 10.1 Metadatos

- `generateMetadata` por producto y categoría.
- `params` y `searchParams` son asíncronos en Next.js 16.
- Título: `{producto} | Nube Quindío` o `{producto} en Armenia | Nube Quindío`.
- Descripción: `short_description` o recorte de 150–160 caracteres.
- Canonical.
- Open Graph y Twitter Card.
- `metadataBase` desde `NEXT_PUBLIC_SITE_URL`.

### 10.2 Datos estructurados

- `Product` con `AggregateOffer` (precio mínimo/máximo, COP, disponibilidad, URL, imagen).
- `BreadcrumbList`.
- `Store` / `LocalBusiness` en home y contacto.
- `FAQPage` en la sección de preguntas.
- `ItemList` en categoría, opcional.

### 10.3 Sitemap y robots

- `sitemap.ts` dinámico: home, categorías, productos activos, combos, envíos, guía, contacto, legales.
- `robots.ts`: permitir tienda; bloquear `/admin`, `/api`, `/checkout`, `/carrito`, `/pedido`.
- `lastModified` desde `updated_at`.

### 10.4 SEO local

- H1 con intención local en categorías.
- Página `/envios` con municipios y contenido real.
- NAP consistente con Google Business Profile.
- No crear cientos de páginas automáticas por ciudad.
- Enlazar redes y Google Maps.

---

## 11. Analytics y marketing

- **Meta Pixel:** solo tras consentimiento de cookies de marketing.
- Eventos:
  - `ViewContent` en producto.
  - `AddToCart`.
  - `InitiateCheckout`.
  - `Lead` al crear pedido (no `Purchase` hasta que haya pago confirmado).
  - `Contact` al hacer clic en WhatsApp.
- **UTM:** guardar `utm_source`, `utm_medium`, `utm_campaign` en `sessionStorage` al aterrizar y enviarlos en el pedido.
- **GA4:** opcional por variable de entorno.
- **Consentimiento:** banner simple con aceptar/rechazar; no cargar pixel antes.
- **Search Console:** verificar dominio y enviar sitemap.
- **Google Business Profile:** categoría, fotos, productos, horario, publicaciones y reseñas.

---

## 12. Accesibilidad

- Contraste AA.
- Foco visible.
- Labels asociados a inputs.
- `alt` en imágenes.
- Navegación por teclado.
- `aria-live` para errores y toasts.
- No depender solo del color para estado.
- Botones con tamaño mínimo 44×44 px en móvil.
- `prefers-reduced-motion`.

---

## 13. Rendimiento

- Server rendering para SEO.
- Imágenes optimizadas por tamaño y caché.
- JS mínimo; Client Components solo donde se necesita.
- Fuentes con `next/font` y `display: swap`.
- Lazy load de imágenes bajo el fold.
- Sin librerías de animación pesadas.
- Lighthouse objetivo:
  - Performance móvil > 80.
  - SEO > 95.
  - Accessibility > 90.
  - Best Practices > 90.

---

## 14. Contenido y copy

- Español Colombia, tuteo.
- Frases cortas.
- Beneficio antes que característica.
- Sin exageraciones.
- Sin claims médicos.
- Precios siempre con “COP” o “$” y separador de miles.
- Aclarar “precio final” o “IVA incluido” según definición contable.
- Medidas siempre con `×` y `cm`.
- Botones: “Agregar al carrito”, “Comprar por WhatsApp”, “Calcular envío”, “Confirmar pedido”.

### Ejemplos

- “Duerme mejor, sin salir de Armenia.”
- “Elige tu medida y te confirmamos disponibilidad por WhatsApp.”
- “Entrega local coordinada en 24–72 horas.”
- “Base dividida: se entrega en 2 piezas.”

Evitar:

- “El mejor colchón del mundo.”
- “Cura el dolor de espalda.”
- “Envío gratis” si no aplica a la zona.

---

## 15. Criterios de aceptación

1. La tienda se ve bien en 360 px, 768 px y 1440 px.
2. El usuario puede elegir variante y ver precio/stock sin recargar.
3. El carrito persiste al recargar.
4. El checkout calcula el envío por municipio.
5. La confirmación muestra el pedido y el botón de WhatsApp.
6. Las imágenes de Drive se ven con `srcSet` y placeholder.
7. Las previews de WhatsApp muestran imagen y título.
8. El admin puede crear producto, variante, imagen y combo sin SQL.
9. El panel de pedidos es usable en celular.
10. No hay errores de hydration en consola.

---

## 16. Fase 3 — Bandeja de conversaciones y copiloto (no MVP)

> **Fase 3 — diseño futuro. No implementar en el MVP.**
> Negocio: `docs/11-whatsapp-oficial-y-agente.md`.
> MCP: `docs/12-mcp-whatsapp.md`.

### 16.1 Rutas futuras

```text
/admin/conversaciones
/admin/conversaciones/[id]
/admin/whatsapp/plantillas
/admin/whatsapp/opt-in
```

### 16.2 Bandeja de conversaciones

- Lista con:
  - nombre y teléfono,
  - último mensaje,
  - estado `bot` / `human` / `closed`,
  - etiqueta de opt-in,
  - pedido asociado,
  - tiempo desde el último mensaje.
- Filtros: pendientes, míos, bot, humanos, cerrados.
- Contador de no leídos.
- Asignación a asesor.
- Botón “Tomar conversación” y “Devolver al bot”.

### 16.3 Chat

- Historial de mensajes entrantes y salientes.
- Indicador de ventana de 24 h.
- Estado de entrega/lectura.
- Envío de texto y plantillas.
- Adjuntar imagen o documento (solo si la API lo permite).
- Notas internas separadas del chat.
- Datos del cliente y pedidos asociados.
- Botón de handoff.

### 16.4 Copiloto

- Panel lateral con sugerencia del agente.
- Botones:
  - “Usar sugerencia”,
  - “Editar”,
  - “Descartar”.
- La sugerencia muestra:
  - producto y variante,
  - precio,
  - stock,
  - envío,
  - fuentes/tools usadas.
- El humano siempre envía; el copiloto no envía solo.
- Si el copiloto no tiene un dato, muestra “No consultado” y no inventa.

### 16.5 Agente autónomo

- Badge “Agente” en la conversación.
- Botón “Pausar agente”.
- Handoff con resumen.
- Panel de estado:
  - ventana 24 h,
  - FEP,
  - opt-in,
  - última tool,
  - costo estimado.
- El agente nunca muestra datos de tarjeta.
- Si el cliente pide humano, se pasa de inmediato.

### 16.6 Plantillas y opt-in

- Lista de plantillas con estado `APPROVED`, `PENDING`, `REJECTED`.
- Categoría, idioma y calidad.
- Botón “Sincronizar con Meta”.
- Centro de opt-in por contacto:
  - fuente,
  - fecha,
  - categorías,
  - estado,
  - botón de baja.

### 16.7 Componentes futuros

```text
components/admin/
├── ConversationList.tsx
├── ConversationChat.tsx
├── MessageBubble.tsx
├── WindowStatus.tsx
├── CopilotPanel.tsx
├── HandoffDialog.tsx
├── TemplatePicker.tsx
└── OptInBadge.tsx
```

### 16.8 Reglas de UX

- No mostrar el token ni el prompt del sistema.
- No permitir que el agente envíe marketing sin opt-in.
- No permitir cerrar una conversación sin resolver o handoff.
- No mostrar datos de otros contactos.
- Mobile-first para responder desde el celular.
- El asesor debe poder tomar control en un clic.
- El historial debe ser claro y auditables.

### 16.9 Criterios de aceptación futuros

1. El asesor ve y responde conversaciones.
2. El copiloto sugiere sin enviar.
3. El agente se pausa al hacer handoff.
4. El opt-in/opt-out se ve y se respeta.
5. La ventana de 24 h se muestra.
6. El costo por conversación se ve.
7. No se muestran datos de otros contactos.
8. El MVP no depende de esta pantalla.
