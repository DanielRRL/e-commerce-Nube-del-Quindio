# Assets de producción

Imágenes estáticas optimizadas para la tienda.

## Carpetas

- `brand/`: logo, isotipo, favicon y OG por defecto.
- `home/`: hero, combo destacado y entrega local.
- `categories/`: imágenes de categorías.
- `placeholders/`: imagen de producto por defecto y fallback de error.
- `icons/`: iconos de redes y WhatsApp si no se usan desde `lucide-react`.

## Reglas

- WebP/JPG optimizado para fotos; SVG para logos e iconos.
- Peso ideal: menos de 300–500 KB por asset.
- Relación 4:5 para producto; 16:9 o 3:1 para hero.
- Texto alternativo se define en el componente, no en el nombre del archivo.
- Las fotos de producto reales no van aquí: vienen de Google Drive a través de `/media/drive/...`.
