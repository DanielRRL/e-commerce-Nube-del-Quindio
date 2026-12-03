# 06 — Imágenes y medios

**Proyecto:** Nube Quindío  
**Documento:** estrategia de imágenes con Google Drive + caché local  
**Versión:** 1.0  
**Decisión:** sin S3, sin Cloudinary y sin uploads multipart en el MVP

---

## 1. Objetivo

Permitir que el propietario administre las fotos de los productos desde Google Drive, pegando un enlace en el panel, sin pagar un servicio de almacenamiento ni configurar credenciales de nube.

La imagen debe:

- verse en la tienda,
- funcionar en celular,
- cargar rápido,
- tener una URL estable del dominio de la tienda,
- funcionar en las previews de WhatsApp, Facebook y Google,
- sobrevivir si Google Drive tiene una caída temporal,
- y no convertirse en un punto de fallo permanente.

---

## 2. Por qué no enlazar Drive directamente

Google Drive no es un CDN. Los enlaces `uc?export=view` o `open?id=` pueden devolver:

- una página HTML en vez de la imagen,
- una pantalla de advertencia de virus,
- un redirect,
- un error de CORS,
- o una imagen con permisos que el visitante no tiene.

El endpoint `https://drive.google.com/thumbnail?id=FILE_ID&sz=w1600` es más confiable para archivos públicos, pero sigue siendo un servicio sin SLA, con posibles límites de hotlinking y sin control de caché.

Además, si WhatsApp o Facebook intentan leer una URL de Drive, la preview puede fallar. Para SEO y redes necesitamos una URL misma-origen.

**Solución:** Google Drive como origen + proxy y caché local en Go.

### 2.1 Riesgo de depender de Drive

El endpoint `thumbnail` de Google Drive no es una API oficial con SLA ni un contrato de CDN. Google puede cambiar su comportamiento, limitar el hotlinking o pedir verificación si detecta mucho tráfico.

Mitigaciones:

- Cachear localmente al guardar y al primer acceso.
- Servir siempre desde el dominio de la tienda.
- Tener un placeholder.
- Documentar la migración a S3/R2.
- Mantener una copia mensual de los originales.

Para un catálogo pequeño y tráfico local, el riesgo es aceptable. Si el negocio crece, la migración es reversible.

### 2.2 Qué se reutiliza de Variedades Danii

Variedades Danii ya resolvió la parte más importante: aceptar enlaces de Drive, extraer el `file_id` y normalizarlos al endpoint `thumbnail`. En este proyecto se conserva esa lógica, pero se corrige el punto débil: en lugar de usar la URL de Drive directamente en cada `<img>` y en `og:image`, el backend la descarga, la cachea y la sirve desde el dominio de la tienda.

| Variedades Danii | Nube Quindío |
|---|---|
| `normaliseDriveUrl()` en el admin | Normalización en Go al guardar. |
| `getImageSrc()` en cada componente | URL canónica calculada por el API. |
| Enlace directo a `drive.google.com/thumbnail` | Proxy `/media/drive/{file_id}` con caché. |
| Preview social con URL de Drive | Preview social con URL de la tienda. |
| Sin caché local | Caché en volumen, reconstruible. |

---

## 3. Arquitectura

```mermaid
flowchart LR
    A[Admin pega enlace de Drive] --> G[Go API]
    G -->|extrae file_id| N[Normalizador]
    N -->|valida| D[Google Drive thumbnail]
    D -->|imagen| G
    G -->|guarda| C[(Caché local<br/>/data/media-cache)]
    G -->|registra metadatos| P[(PostgreSQL)]
    B[Navegador / WhatsApp / Google] -->|GET /media/drive/FILE_ID| G
    G -->|cache hit| C
    G -->|cache miss| D
```

### Componentes

| Componente | Responsabilidad |
|---|---|
| Admin | Pegar enlace, alt, variante y orden. |
| Go API | Normalizar, validar, cachear, servir y registrar. |
| Google Drive | Guardar los archivos originales. |
| Caché local | Evitar descargar en cada visita y resistir caídas. |
| PostgreSQL | Guardar `source_url`, `drive_file_id`, `alt`, `variant_id`, `sort_order`. |

**No hay S3, Cloudinary, bucket, credenciales de storage ni uploads multipart.**

---

## 4. Formatos de enlace aceptados

El administrador puede pegar cualquiera de estos:

```text
https://drive.google.com/file/d/FILE_ID/view?usp=sharing
https://drive.google.com/open?id=FILE_ID
https://drive.google.com/uc?id=FILE_ID
https://drive.google.com/uc?export=view&id=FILE_ID
https://drive.google.com/thumbnail?id=FILE_ID&sz=w2000
https://docs.google.com/file/d/FILE_ID/view
```

El backend extrae `FILE_ID` con una regla equivalente a:

```text
(?:drive|docs)\.google\.com/(?:file/d/|open\?id=|uc\?.*id=|thumbnail\?id=)([A-Za-z0-9_-]+)
```

El `file_id` solo puede contener letras, números, guiones y guiones bajos.

Si el enlace no es de Google Drive, se puede aceptar como `source_type=external` solo si ya es una URL pública de imagen. No se proxea ni se descarga.

---

## 5. Normalización

La URL canónica de origen es:

```text
https://drive.google.com/thumbnail?id=FILE_ID&sz=w1600
```

Tamaños permitidos:

| Uso | `w` | Ejemplo |
|---|---|---|
| Miniatura de admin / carrito | 600 | `/media/drive/FILE_ID?w=600` |
| Open Graph / preview social | 1200 | `/media/drive/FILE_ID?w=1200` |
| Producto (por defecto) | 1600 | `/media/drive/FILE_ID?w=1600` |
| Calidad alta / zoom | 2000 | `/media/drive/FILE_ID?w=2000` |

Google escala proporcionalmente. No se recorta la imagen en el backend; el recorte visual se hace con CSS (`object-fit: cover`) en un contenedor de relación 4:5.

---

## 6. Validación al guardar

Cuando el admin guarda una imagen:

1. Extraer el `file_id`.
2. Rechazar hosts distintos de `drive.google.com` o `docs.google.com`.
3. Descargar `https://drive.google.com/thumbnail?id=FILE_ID&sz=w1600` con:
   - timeout de 10 segundos,
   - `User-Agent` de navegador,
   - máximo 10 MB,
   - máximo 3 redirecciones.
4. Verificar:
   - HTTP 200,
   - `Content-Type` empieza con `image/`,
   - los primeros bytes corresponden a JPEG, PNG, WebP o GIF (magic bytes).
5. Guardar en caché de forma atómica (archivo temporal + rename).
6. Registrar en `product_images`.
7. Devolver `url`, `url_600`, `url_1200`, `url_1600`.

Si falla, devolver:

```json
{
  "error": {
    "code": "IMAGE_UNREACHABLE",
    "message": "No pudimos leer la imagen. Verifica que el archivo esté compartido como 'Cualquier persona con el enlace' y que sea una imagen."
  }
}
```

### Por qué validar los magic bytes

El `Content-Type` puede mentir. Los primeros bytes permiten detectar si es realmente una imagen y evitar guardar HTML, PDFs o archivos maliciosos.

### Por qué cachear al guardar

- El admin ve de inmediato si el enlace funciona.
- La primera visita del cliente ya tiene caché.
- Las previews sociales encuentran la imagen disponible.

---

## 7. Servicio público de imágenes

### 7.1 Ruta

```http
GET /media/drive/{file_id}?w=1600
```

- `w` permitido: `600`, `1200`, `1600`, `2000`.
- Si no se envía, `1600`.
- Si se envía un valor inválido, `400`.

### 7.2 Respuesta

- `200` con bytes de imagen.
- `Content-Type` detectado (`image/jpeg`, `image/png`, `image/webp`).
- `Cache-Control: public, max-age=31536000, immutable`.
- `X-Content-Type-Options: nosniff`.
- `Content-Length`.
- `ETag` opcional con hash del archivo.

### 7.3 Cache miss

1. Verificar si existe `MEDIA_CACHE_DIR/drive/{file_id}-{w}.{ext}`.
2. Si no existe, descargar de Drive.
3. Validar.
4. Escribir en un archivo temporal.
5. Renombrar atómicamente.
6. Servir.

Si dos requests piden la misma imagen al mismo tiempo, se permite descargar dos veces; no es crítico para el volumen del MVP. Si se quiere evitar, usar un `singleflight` por clave.

### 7.4 Cache hit

- Servir el archivo local.
- No llamar a Google.
- Responder con cache headers largos.
- Si el archivo local está corrupto, borrarlo y reintentar una vez.

### 7.5 Estructura de caché

```text
MEDIA_CACHE_DIR/
└── drive/
    ├── 1AbC...-600.jpg
    ├── 1AbC...-1200.jpg
    ├── 1AbC...-1600.jpg
    └── 1AbC...-2000.jpg
```

La extensión se toma del `Content-Type` detectado (`jpg`, `png`, `webp` o `gif`). El ejemplo usa `.jpg` porque el thumbnail de Drive suele devolver JPEG.

- La caché es **descartable**.
- Si se borra el volumen, se reconstruye desde Drive.
- No se respalda.
- Se puede limpiar manualmente si crece.

---

## 8. Modelo de datos

```sql
CREATE TABLE product_images (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id     UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    variant_id     UUID REFERENCES product_variants(id) ON DELETE SET NULL,
    source_type    TEXT NOT NULL DEFAULT 'drive'
                   CHECK (source_type IN ('drive', 'external')),
    source_url     TEXT NOT NULL,
    drive_file_id  TEXT,
    alt            TEXT NOT NULL DEFAULT '',
    sort_order     INT NOT NULL DEFAULT 0,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

- `source_url`: enlace original pegado por el admin.
- `drive_file_id`: ID extraído.
- `alt`: texto alternativo obligatorio en la práctica.
- `variant_id`: si la imagen es específica de una variante.
- `sort_order`: orden de la galería.
- No se guardan binarios.

### URL calculada

| `source_type` | `url` |
|---|---|
| `drive` | `/media/drive/{drive_file_id}` |
| `external` | `source_url` |

El API devuelve `url`, `url_600`, `url_1200`, `url_1600`.

---

## 9. Flujo del administrador

### 9.1 Preparar la carpeta de Drive

```text
Nube Quindío/
├── Productos/
│   ├── Colchón Ortopédico Comfort/
│   │   ├── 01-frente.jpg
│   │   ├── 02-lado.jpg
│   │   └── 03-detalle.jpg
│   └── Base Cama Lino/
│       ├── 01-frente.jpg
│       └── 02-detalle.jpg
├── Combos/
├── Home/
└── Categorias/
```

### 9.2 Subir la imagen

- Formato: JPG, PNG o WebP.
- Ancho recomendado: 1600–2000 px.
- Relación: 4:5 para producto; 1:1 para detalle.
- Peso: ideal < 1 MB; máximo 10 MB.
- Sin texto quemado, sin capturas de WhatsApp, sin marcas de agua ajenas.
- Nombre descriptivo, sin espacios raros.

### 9.3 Compartir

1. Clic derecho en el archivo o carpeta.
2. “Compartir”.
3. “Acceso general”.
4. “Cualquier persona con el enlace”.
5. Permiso “Lector”.
6. Copiar enlace.

> Si el archivo está restringido, la validación fallará. No usar “Restringido”.

### 9.4 Pegar en el admin

1. Entrar a `/admin/productos/{id}`.
2. Pestaña “Imágenes”.
3. Pegar el enlace.
4. Escribir el texto alternativo.
5. Seleccionar variante si aplica.
6. Guardar.
7. El sistema valida y muestra la preview.
8. Reordenar arrastrando o con flechas.

### 9.5 Reemplazar una imagen

**Preferido:** subir un archivo nuevo a Drive y actualizar el enlace. El nuevo `file_id` genera una URL nueva y evita caché vieja.

**Si se reemplaza el contenido manteniendo el mismo archivo:** usar “Refrescar caché” en el admin. Esto borra las versiones locales y vuelve a descargar.

---

## 10. Uso en el frontend

El API entrega URLs ya calculadas. El componente de imagen:

```tsx
<img
  src={image.url_1600}
  srcSet={`${image.url_600} 600w, ${image.url_1200} 1200w, ${image.url_1600} 1600w`}
  sizes="(max-width: 768px) 100vw, 50vw"
  alt={image.alt}
  loading="lazy"
  decoding="async"
  width={800}
  height={1000}
  onError={(e) => { e.currentTarget.src = '/images/placeholder.jpg'; }}
/>
```

- No se usa `next/image` para Drive; el proxy ya entrega tamaños y caché.
- La imagen principal del producto puede usar `loading="eager"` y `fetchPriority="high"`.
- Las miniaturas usan `w=600`.
- Open Graph usa `url_1200` absoluta.
- El placeholder vive en `frontend/public/images/placeholder.jpg`.

### Open Graph

```ts
openGraph: {
  images: [{ url: `${siteUrl}${image.url_1200}`, width: 1200, height: 1500, alt: image.alt }]
}
```

La URL debe ser absoluta y del dominio de la tienda, no de Drive.

---

## 11. SEO y redes sociales

- La imagen se sirve desde `https://tienda.com/media/drive/...`, no desde `drive.google.com`.
- Google Images puede indexarla con el `alt` correcto.
- WhatsApp/Facebook obtienen una URL estable y con `Content-Type` correcto.
- El `sitemap` no incluye imágenes, pero las páginas de producto sí.
- No se usa la URL de Drive en `og:image`.
- Si una imagen falla, la página muestra el placeholder y no rompe la preview.

---

## 12. Seguridad

### 12.1 SSRF

El proxy solo acepta:

- `drive.google.com`
- `docs.google.com`

No se permite `http://`, `localhost`, IPs privadas, `file://`, `ftp://` ni hosts arbitrarios.

### 12.2 Tamaño y tiempo

- Timeout de conexión: 5 s.
- Timeout total: 10 s.
- Tamaño máximo: 10 MB.
- Máximo 3 redirecciones.
- Se rechaza `Content-Length` mayor al límite.

### 12.3 Contenido

- `Content-Type` debe empezar con `image/`.
- Magic bytes válidos.
- `X-Content-Type-Options: nosniff`.
- No se ejecuta ningún archivo.
- No se sirve HTML.

### 12.4 Privacidad

- Las imágenes de producto son públicas por diseño.
- No subir documentos personales, facturas o fotos privadas a la carpeta de productos.
- La carpeta de Drive debe ser exclusiva del catálogo.

### 12.5 Rate limit

- Validación de imagen: 30 por minuto por admin.
- Proxy público: sin límite propio; la caché absorbe.
- Si hay abuso, se puede limitar por IP en el proxy.

---

## 13. Fallos y solución de problemas

| Síntoma | Causa probable | Solución |
|---|---|---|
| `IMAGE_UNREACHABLE` | Archivo privado | Compartir como “Cualquier persona con el enlace”. |
| `IMAGE_UNREACHABLE` | Enlace de una carpeta, no de un archivo | Abrir la imagen y copiar su enlace. |
| `IMAGE_UNREACHABLE` | Formato no soportado | Subir JPG/PNG/WebP. |
| Imagen vieja después de reemplazarla | Mismo `file_id` y caché previa | “Refrescar caché” o subir archivo nuevo. |
| Preview de WhatsApp sin imagen | URL de Drive en `og:image` | Usar `url_1200` misma-origen. |
| Imagen lenta la primera vez | Cache miss | Se cachea al guardar; si no, la primera visita la descarga. |
| Drive devuelve HTML | Archivo privado o bloqueo | Validar permisos; revisar logs. |
| Error 429 de Google | Hotlinking excesivo | La caché debe absorber; revisar que no se esté saltando el proxy. |
| Caché perdida | Volumen reiniciado | Se reconstruye desde Drive; no es crítico. |
| Drive sin cuota | Cuenta llena | Liberar espacio o migrar a otro origen. |

---

## 14. Costos

| Elemento | Costo |
|---|---|
| Google Drive | Incluido en la cuenta de Google del negocio (15 GB gratuitos o plan existente). |
| Caché local | Incluida en el volumen del servidor (pocos cientos de MB). |
| S3 / Cloudinary | $0 en el MVP. |
| CDN externo | $0 en el MVP. |

Para 300 imágenes de ~1 MB, el almacenamiento es ~300 MB, más las versiones de 600/1200/1600/2000 px. La caché puede llegar a 1–2 GB; sigue siendo manejable en un volumen pequeño.

Controles operativos:

- `MEDIA_CACHE_MAX_BYTES` limita el tamaño total (por defecto 2 GB).
- `MEDIA_CACHE_TTL_HOURS` elimina archivos sin uso (por defecto 720 horas).
- La limpieza se ejecuta como máximo una vez por hora y protege los archivos que se siguen sirviendo.
- Las descargas simultáneas de la misma imagen se deduplican con `singleflight`.
- Solo se aceptan redirecciones HTTPS hacia `drive.google.com`, `docs.google.com` o `*.googleusercontent.com`.

---

## 15. Backup y migración

### 15.1 Backup

- Los originales viven en Google Drive.
- La base guarda los enlaces.
- La caché no se respalda.
- Mantener una copia de la carpeta de Drive en otro lugar (Google Takeout, disco externo) una vez al mes.
- Si se pierde la cuenta de Drive, se pierden las imágenes originales; la caché local puede servir temporalmente, pero no es un backup.

### 15.2 Migración a S3/R2/Cloudinary

Si el negocio crece:

1. Implementar un nuevo backend de medios que descargue los originales de Drive.
2. Subirlos a S3/R2.
3. Cambiar `source_type` a `external` o agregar `source_type='s3'`.
4. Mantener el contrato `url`, `url_600`, `url_1200`, `url_1600`.
5. No cambiar las páginas ni el SEO.

La decisión de Drive es reversible.

---

## 16. Pruebas

### Unitarias

- Normalizar todos los formatos de enlace.
- Rechazar hosts no permitidos.
- Rechazar `file_id` inválido.
- Detectar magic bytes.
- Calcular URLs `w=600/1200/1600/2000`.

### Integración

- Guardar una imagen válida y verificar que se cachea.
- Segundo request no llama a Drive.
- Imagen privada devuelve `IMAGE_UNREACHABLE`.
- HTML disfrazado de imagen se rechaza.
- Archivo mayor a 10 MB se rechaza.
- Borrar caché y reconstruir.
- Refresh borra y vuelve a descargar.

### Manual

- Subir una foto desde el celular a Drive.
- Compartirla y pegarla en el admin.
- Verla en producto, carrito y checkout.
- Compartir el producto en WhatsApp y ver la preview.
- Reemplazar la foto y refrescar caché.

---

## 17. Criterios de aceptación

1. El admin puede agregar una imagen solo con un enlace de Drive y un alt.
2. Una imagen privada se rechaza con un mensaje claro.
3. La imagen se ve en la tienda con una URL `/media/drive/...`.
4. La segunda visita no descarga de Drive.
5. La preview de WhatsApp usa una URL de la tienda.
6. Borrar la caché no rompe la tienda; se reconstruye.
7. No existe endpoint de upload ni credenciales S3.
8. El `file_id` se extrae de todos los formatos documentados.
9. El proxy no acepta hosts arbitrarios.
10. La imagen tiene `alt`, orden y variante opcional.

---

## 18. Checklist operativo

- [ ] Crear carpeta “Nube Quindío” en Drive.
- [ ] Crear subcarpetas por producto.
- [ ] Subir fotos en JPG/PNG/WebP, 1600–2000 px.
- [ ] Compartir como “Cualquier persona con el enlace” → Lector.
- [ ] Pegar enlace en el admin.
- [ ] Escribir alt descriptivo.
- [ ] Asignar variante si aplica.
- [ ] Verificar preview.
- [ ] Revisar en móvil.
- [ ] Compartir producto en WhatsApp y validar preview.
- [ ] Programar copia mensual de la carpeta de Drive.
