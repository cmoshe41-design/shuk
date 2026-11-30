# SHUKCOMMERCE

## Archivos
- `index.html`: estructura de la página principal.
- `styles.css`: diseño responsive.
- `products.js`: catálogo editable.
- `app.js`: filtros, carrito, cálculo de envío y pedido por WhatsApp.
- `robots.txt`, `sitemap.xml`, `llms.txt`: archivos iniciales para descubrimiento.

## Publicar en GitHub y Vercel
1. Crea un repositorio nuevo en GitHub llamado `shukcommerce`.
2. Sube todos los archivos y conserva esta estructura en la raíz.
3. En Vercel selecciona **Add New → Project**, importa el repositorio.
4. Para este sitio estático no necesitas framework ni comando de build. Deja el directorio raíz como `./`.
5. Pulsa Deploy.
6. Cuando Vercel genere el dominio, reemplaza `TU-DOMINIO.vercel.app` en `index.html`, `robots.txt` y `sitemap.xml`.

## Importante antes de vender
`products.js` contiene solamente un producto de ejemplo, con precios ilustrativos. Agrega el catálogo completo y confirma las tarifas reales de 3, 5, 10 y 100 unidades antes de publicar ventas. La membresía VIP y el checkout por WhatsApp son informativos; no hay pasarela de pago, autenticación ni backend conectados.
