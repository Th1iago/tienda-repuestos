# Tienda de repuestos

Simulador de compra online: ver catálogo → filtrar → agregar al carrito → modificar cantidades → calcular total con IVA → confirmar compra con datos de contacto → comprobante. Sin login.

## Cómo correrlo

`fetch` no funciona abriendo `index.html` con doble clic (`file://`). Usá un servidor local:

1. Abrí la carpeta en VS Code.
2. Instalá la extensión **Live Server**.
3. Click derecho en `index.html` → *Open with Live Server*.

## Estructura

- `index.html`
- `css/styles.css`
- `js/main.js` (estado y lógica), `js/ui.js` (render y librerías), `js/storage.js` (localStorage)
- `data/productos.json` (base de datos simulada, consumida con `fetch`)
- `assets/logo.svg`

## Tecnologías

JavaScript (módulos ES), `fetch` con `async/await` + `try/catch/finally`, `localStorage`, Toastify y SweetAlert2 (vía CDN).
