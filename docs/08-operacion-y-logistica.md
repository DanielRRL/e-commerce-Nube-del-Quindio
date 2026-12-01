# 08 — Operación y logística

**Proyecto:** Nube Quindío
**Documento:** operación del negocio, pedidos, entregas, WhatsApp, imágenes y respaldos
**Versión:** 1.0

---

## 1. Ciclo del pedido

```text
pending_confirmation
        │
        ▼
    confirmed  ──────────────┐
        │                    │
        ▼                    │
    preparing                │
        │                    │
        ▼                    │
      ready                  │
        │                    │
        ├── pickup ──► delivered
        │
        ▼
   in_transit
        │
        ▼
    delivered

Cualquier estado antes de delivered puede pasar a cancelled.
```

### 1.1 Significado

| Estado | Qué significa | Quién actúa |
|---|---|---|
| `pending_confirmation` | Pedido creado; stock aún no descontado. | Admin contacta al cliente. |
| `confirmed` | Stock descontado; pedido aceptado. | Admin prepara. |
| `preparing` | En armado, alistamiento o fabricación. | Bodega / admin. |
| `ready` | Listo para entregar o recoger. | Admin coordina. |
| `in_transit` | En ruta de entrega. | Domiciliario / admin. |
| `delivered` | Entregado al cliente. | Admin cierra. |
| `cancelled` | Cancelado; si tenía stock, se devolvió. | Admin. |

### 1.2 Reglas

- Crear pedido **no** descuenta stock.
- Confirmar pedido **sí** descuenta stock, en una transacción.
- Cancelar antes de confirmar no toca stock.
- Cancelar después de confirmar devuelve stock una sola vez.
- Un pedido entregado no se cancela; se maneja como garantía o devolución manual.
- No se editan ítems ni precios de un pedido; se cancela y se crea otro.
- Sí se pueden corregir nombre, teléfono, dirección y notas antes de despachar.

---

## 2. Stock

### 2.1 Regla de oro

**Todo cambio de stock genera un movimiento.**

No se edita `stock_quantity` directamente. El admin usa “Ajustar inventario” y elige un motivo:

| Motivo | Cuándo |
|---|---|
| `initial` | Al crear la variante con stock inicial. |
| `purchase` | Llega mercancía del proveedor. |
| `sale` | Se confirma un pedido. |
| `return` | Se cancela un pedido confirmado o se devuelve producto. |
| `adjustment` | Conteo físico o corrección. |
| `damage` | Producto dañado, manchado o incompleto. |

### 2.2 Stock bajo

- Cada variante tiene `low_stock_threshold`.
- El dashboard muestra variantes en o por debajo del umbral.
- El admin decide si repone, desactiva o marca “bajo pedido”.

### 2.3 Bajo pedido

- `track_stock=false` significa “bajo pedido”.
- No se descuenta stock.
- Se muestra “Bajo pedido” en la tienda.
- El admin confirma con el proveedor antes de prometer fecha.

### 2.4 Conteo físico

1. Filtrar inventario por categoría.
2. Contar físicamente.
3. Ajustar con motivo `adjustment` y nota “Conteo físico [fecha]”.
4. Revisar diferencias.
5. Guardar evidencia si hay faltantes.

---

## 3. Formas de pago

### 3.1 WhatsApp

- Método por defecto.
- El cliente crea el pedido y envía el resumen.
- El asesor confirma disponibilidad, pago y entrega.
- El admin marca `payment_status=paid` cuando recibe el pago.

### 3.2 Transferencia

- Se habilitan los datos bancarios por WhatsApp, no en la web.
- El cliente envía comprobante.
- El admin registra `payment_reference`.
- Si es parcial, `partial`.

### 3.3 Contraentrega

- Se habilita en configuración si el negocio lo acepta.
- Recomendado solo en Armenia o zona propia.
- El admin marca `paid` al entregar y recibir el dinero.
- Si el cliente no recibe, se reprograma o se cancela.

### 3.4 Fase 3D: pasarela

Wompi (PSE, Nequi, tarjetas) se integra después de validar el MVP. Requiere:

- empresa/RUT y cuenta bancaria,
- vinculación de comercio aprobada,
- webhook idempotente,
- tabla `payment_events`,
- conciliación,
- manejo de reembolsos,
- pruebas de pago duplicado, pago tardío y última unidad.

No se implementa ahora.

---

## 4. Zonas y tarifas

### 4.1 Configuración por municipio

Cada zona tiene:

- departamento,
- municipio,
- tarifa base,
- recargo por voluminoso/divisible,
- umbral de envío gratis (opcional),
- ETA,
- estado activo.

### 4.2 Ejemplo de tabla operativa

| Municipio | Tarifa base | Recargo voluminoso | Envío gratis desde | ETA |
|---|---:|---:|---:|---|
| Armenia | $25.000 | $20.000 | $2.000.000 | 24–72 h |
| Calarcá | $35.000 | $25.000 | $2.500.000 | 24–72 h |
| Circasia | $35.000 | $25.000 | $2.500.000 | 24–72 h |
| Montenegro | $35.000 | $25.000 | $2.500.000 | 24–72 h |
| La Tebaida | $35.000 | $25.000 | $2.500.000 | 24–72 h |
| Quimbaya | $35.000 | $25.000 | $2.500.000 | 24–72 h |
| Filandia | $40.000 | $30.000 | $2.500.000 | 48–72 h |

> Valores de ejemplo. El propietario debe validarlos con costos reales de combustible, peajes, tiempo y personal.

### 4.3 Reglas

- El recargo voluminoso se aplica una vez por pedido, no por producto.
- Si hay envío gratis, también se exonera el recargo.
- Recogida en tienda: envío $0.
- Municipio no listado: no se crea pedido; se cotiza por WhatsApp.
- Zonas rurales o direcciones de difícil acceso: confirmar por WhatsApp antes de prometer tarifa.

### 4.4 Clases logísticas

| Clase | Ejemplo | Efecto |
|---|---|---|
| `boxed` | Colchón enrollado en caja | Entrega normal. |
| `standard` | Almohada, protector | Entrega normal. |
| `oversized` | Base entera, colchón tradicional | Recargo voluminoso. |
| `split` | Base dividida | Recargo + 2 bultos; puede requerir armado. |

`requires_assembly` no cambia la tarifa, pero se muestra y se coordina.

---

## 5. WhatsApp

### 5.1 Principios

- El pedido existe antes de abrir WhatsApp.
- El botón no se abre automáticamente; el cliente hace clic.
- El mensaje debe ser corto y útil.
- El asesor responde en horario comercial.
- No se promete disponibilidad sin revisar stock.

### 5.2 Plantillas

**Confirmación de pedido recibido**

```text
Hola {nombre}, recibimos tu pedido #{numero} en Nube Quindío.

Resumen:
{items}

Total: {total}
Entrega: {ciudad} / {direccion}

Vamos a revisar disponibilidad y te confirmamos el pago y la entrega.
```

**Pago por transferencia**

```text
Hola {nombre}, para confirmar el pedido #{numero} puedes transferir a:

Banco: {banco}
Cuenta: {cuenta}
Titular: {titular}
Valor: {total}

Cuando tengas el comprobante, envíalo por aquí. Gracias.
```

**Coordinación de entrega**

```text
Hola {nombre}, tu pedido #{numero} está listo.

Podemos entregarlo en {ciudad} el {fecha}, en la franja {franja}.
¿Te funciona? Si necesitas armado, confírmanos si hay ascensor o escaleras.
```

**Pedido entregado**

```text
Hola {nombre}, esperamos que disfrutes tu compra. Si todo está bien, nos ayudaría mucho una reseña en Google. Gracias por comprar en Nube Quindío.
```

### 5.3 Buenas prácticas

- Responder en menos de 2 horas en horario comercial.
- Confirmar stock antes de prometer fecha.
- No enviar datos bancarios sin confirmar el pedido.
- Registrar en el pedido lo acordado por WhatsApp.
- No usar WhatsApp personal; usar WhatsApp Business.
- Guardar respuestas rápidas.

---

## 6. Rutina del administrador

### 6.1 Diaria (mañana)

- [ ] Revisar pedidos `pending_confirmation`.
- [ ] Confirmar stock y contactar clientes.
- [ ] Confirmar pedidos con stock disponible.
- [ ] Revisar pagos pendientes.
- [ ] Revisar stock bajo.
- [ ] Revisar entregas del día.

### 6.2 Diaria (tarde)

- [ ] Preparar pedidos.
- [ ] Cambiar a `ready` o `in_transit`.
- [ ] Coordinar entregas.
- [ ] Marcar `delivered`.
- [ ] Registrar pagos recibidos.
- [ ] Agregar notas internas.

### 6.3 Semanal

- [ ] Revisar productos sin stock.
- [ ] Revisar precios y promociones.
- [ ] Revisar fotos faltantes.
- [ ] Revisar pedidos cancelados.
- [ ] Revisar reseñas de Google.
- [ ] Verificar backup.

### 6.4 Mensual

- [ ] Conteo físico de inventario.
- [ ] Revisar márgenes y costos.
- [ ] Revisar campañas y UTM.
- [ ] Limpiar caché de imágenes si creció.
- [ ] Copiar carpeta de Drive a un backup.
- [ ] Revisar términos y precios.

---

## 7. Imágenes en Google Drive

### 7.1 Antes de subir

- Foto propia o con licencia.
- JPG/PNG/WebP.
- 1600–2000 px de ancho.
- 4:5 para producto.
- Sin texto quemado.
- Sin datos personales.

### 7.2 Subir y compartir

1. Crear carpeta del producto en Drive.
2. Subir las fotos.
3. Clic derecho → Compartir.
4. “Cualquier persona con el enlace”.
5. Permiso “Lector”.
6. Copiar enlace.
7. Pegar en el admin.

### 7.3 Reglas

- No mover ni borrar archivos usados en la tienda.
- Para cambiar una foto, subir un archivo nuevo.
- Si se reemplaza el mismo archivo, usar “Refrescar caché”.
- No usar enlaces de carpetas; usar enlaces de archivo.
- No usar enlaces de WhatsApp, Instagram o temporales.
- Mantener una copia mensual de la carpeta.

### 7.4 Si una imagen falla

1. Abrir el enlace en una ventana privada.
2. Verificar que se vea la imagen, no una página de login.
3. Revisar permisos.
4. Revalidar en el admin.
5. Si persiste, subir de nuevo y actualizar el enlace.

---

## 8. Cancelaciones, devoluciones y garantía

### 8.1 Cancelación antes de despachar

- Admin cancela.
- Si el pedido estaba confirmado, se devuelve stock.
- Si había pago, se coordina devolución.
- Registrar motivo en el historial.

### 8.2 Devolución después de entregar

- Se evalúa según política y garantía.
- No hay flujo automatizado en el MVP.
- Si se acepta, el admin ajusta stock con `return` y nota.
- Si hay reembolso, se registra manualmente.

### 8.3 Garantía

- Cubierta por el fabricante y la política del negocio.
- El cliente escribe por WhatsApp.
- Se solicita foto, número de pedido y descripción.
- Se escala al proveedor.
- No prometer plazos que no se puedan cumplir.

### 8.4 Derecho de retracto

- Revisar con abogado la aplicación en Colombia.
- Publicar condiciones en `/terminos`.
- Excepciones: productos personalizados, usados, higiénicos.
- No ocultar la política.

---

## 9. Backups

### 9.1 Qué respaldar

- PostgreSQL: pedidos, productos, enlaces de imágenes, configuración.
- Carpeta de Google Drive: originales de imágenes.
- Variables de entorno y secretos (en gestor seguro).
- Configuración del dominio y DNS.

### 9.2 Frecuencia

- Base de datos: diario.
- Drive: copia mensual.
- Caché de imágenes: no se respalda.

### 9.3 Procedimiento

1. `pg_dump` comprimido.
2. Guardar en almacenamiento externo.
3. Verificar que el archivo se pueda abrir.
4. Probar restauración en una base de prueba.
5. Documentar fecha y responsable.

### 9.4 Recuperación

- Si se cae la base: restaurar el último backup.
- Si se cae Drive: la caché sirve temporalmente; restaurar originales.
- Si se pierde la caché: se reconstruye desde Drive.
- Si se pierde el dominio: restaurar DNS.

---

## 10. Checklist de lanzamiento

### 10.1 Técnico

- [ ] Dominio y HTTPS.
- [ ] Variables de entorno.
- [ ] PostgreSQL y migraciones.
- [ ] Admin creado y contraseña fuerte.
- [ ] Health check.
- [ ] Backup configurado.
- [ ] Sitemap y robots.
- [ ] Google Search Console.
- [ ] Meta Pixel y consentimiento.
- [ ] Prueba de pedido real.

### 10.2 Catálogo

- [ ] Categorías.
- [ ] Productos principales.
- [ ] Variantes y SKU.
- [ ] Precios y precios anteriores.
- [ ] Stock inicial.
- [ ] Fotos desde Drive.
- [ ] Especificaciones.
- [ ] Combos.
- [ ] Zonas y tarifas.

### 10.3 Operación

- [ ] WhatsApp Business.
- [ ] Plantillas.
- [ ] Horario.
- [ ] Dirección.
- [ ] Google Business Profile.
- [ ] Política de envíos.
- [ ] Garantía.
- [ ] Privacidad y términos.
- [ ] Responsable de despachos.

### 10.4 Marketing

- [ ] Instagram.
- [ ] Facebook.
- [ ] TikTok.
- [ ] Google Business Profile.
- [ ] UTM.
- [ ] Primeros anuncios.
- [ ] Enlaces a productos/combo.

---

## 11. Incidentes

| Incidente | Acción |
|---|---|
| Sitio caído | Revisar health check, logs y estado del proveedor. |
| Base de datos caída | Restaurar backup o esperar recuperación del proveedor. |
| Drive no responde | La caché sigue sirviendo; monitorear y reintentar. |
| Imagen rota | Validar permisos, refrescar caché, reemplazar enlace. |
| Pedido duplicado | Verificar idempotencia; cancelar el duplicado. |
| Stock negativo | No debería ocurrir; revisar transacción y corregir con ajuste. |
| Pago no reflejado | Verificar comprobante y marcar manualmente. |
| Cliente no recibe | Reprogramar, cambiar a `ready` con nota. |
| WhatsApp bloqueado | Usar teléfono alterno y revisar política de WhatsApp Business. |

---

## 12. Métricas operativas

- Pedidos pendientes por más de 24 h.
- Tiempo promedio hasta confirmación.
- Tiempo promedio de entrega.
- Pedidos cancelados por falta de stock.
- Productos con stock bajo.
- Clics a WhatsApp.
- Pedidos por canal/UTM.
- Ticket promedio.
- Porcentaje de combos vs. productos sueltos.

---

## 13. Fase 3 — WhatsApp oficial y agente (no MVP)

> **Fase 3 — diseño futuro. No implementar en el MVP.**
> Detalle: `docs/11-whatsapp-oficial-y-agente.md` y `docs/12-mcp-whatsapp.md`.

### 13.1 Cuándo activar

- 20–30 conversaciones/día o pérdida de mensajes.
- Más de una persona atendiendo.
- Necesidad de plantillas, historial, métricas o handoff.
- Ideal: empresa/RUT en trámite; mínimo: portafolio no verificado con 250 destinatarios/24 h.
- Para Wompi: empresa registrada, cuenta bancaria y vinculación aprobada.

Si no se cumple, seguir con WhatsApp manual.

### 13.2 Operación 3A: bandeja humana

- Revisar conversaciones sin asignar.
- Tomar la conversación.
- Responder dentro de la ventana de 24 h.
- Usar plantillas fuera de la ventana.
- Registrar pedido y notas internas.
- Hacer handoff si el caso es complejo.
- Cerrar la conversación cuando termine.

**Rutina:**

- Mañana: revisar conversaciones nuevas y pedidos pendientes.
- Tarde: responder, confirmar pagos y coordinar entregas.
- Cierre: dejar conversaciones sin pendientes o asignadas.

### 13.3 Opt-in y opt-out

- Registrar fuente y fecha.
- No enviar marketing sin opt-in.
- Respetar “BAJA”, “STOP” o solicitud explícita.
- No volver a escribir después de una baja.
- Revisar preferencias por categoría.

### 13.4 Plantillas

- Utilidad: pedido confirmado, pago recibido, en camino, entregado.
- Marketing: promociones, recuperación de carrito, recompra.
- No usar marketing para asuntos transaccionales.
- Revisar estado y calidad antes de enviar.
- Si una plantilla es rechazada, corregir y volver a enviar.

### 13.5 Ventana de 24 horas

- Abierta cuando el cliente escribe.
- Se reinicia con cada mensaje.
- Dentro: texto libre.
- Fuera: solo plantilla aprobada.
- Si no hay plantilla adecuada: handoff o esperar al cliente.

### 13.6 Handoff

- Pasar a humano con resumen.
- Pausar el bot.
- Asignar asesor.
- No perder el historial.
- Devolver al bot solo cuando el caso esté resuelto.

### 13.7 Calidad

- Medir bloqueos, reportes y bajas.
- No enviar demasiados mensajes.
- Personalizar.
- No hacer spam.
- Pausar marketing si baja la calidad.
- Revisar límites de Meta.

### 13.8 Costos

- Revisar consumo por categoría.
- Comparar marketing vs. servicio.
- Medir tokens del LLM por conversación.
- Definir tope diario y mensual.
- Usar anuncios click-to-WhatsApp para aprovechar el FEP.

### 13.9 Wompi (3D)

- No integrar hasta tener empresa/RUT.
- Probar pago aprobado, duplicado, tardío y reembolso.
- Probar última unidad y concurrencia.
- Conciliar pagos con pedidos.
- No marcar pagado sin webhook o confirmación humana.

### 13.10 Criterios de activación

| Fase | Señal |
|---|---|
| 3A | 20–30 conversaciones/día; WhatsApp manual pierde mensajes. |
| 3B | 3A estable; 50+ conversaciones/semana; preguntas repetitivas. |
| 3C | 3B con >80% de aprobación; <1% de alucinaciones; handoff probado. |
| 3D | Empresa registrada; Wompi aprobado; concurrencia probada. |

**Si no se cumple la señal, no se activa.**
