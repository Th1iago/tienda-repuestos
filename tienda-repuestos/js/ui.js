const seleccionar = (selector) => document.querySelector(selector);

const listaProductos = seleccionar("#lista-productos");
const listaCarrito = seleccionar("#lista-carrito");
const estado = seleccionar("#estado");
const selectorCategoria = seleccionar("#filtro-categoria");

const COLORES_AVISO = {
    ok: "linear-gradient(to right, #15803d, #22c55e)",
    error: "linear-gradient(to right, #b91c1c, #ef4444)"
};

export const formatearPrecio = (valor) =>
    valor.toLocaleString("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 });

const escaparHtml = (texto) =>
    texto.replace(/[&<>"']/g, (caracter) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[caracter]);

function crearElemento(etiqueta, clase, texto) {
    const elemento = document.createElement(etiqueta);
    if (clase) elemento.className = clase;
    if (texto !== undefined) elemento.textContent = texto;
    return elemento;
}

// ---------- Librerías: Toastify y SweetAlert2 ----------
export function mostrarAviso(texto, tipo = "ok") {
    Toastify({
        text: texto,
        duration: 3000,
        gravity: "top",
        position: "right",
        close: true,
        style: { background: COLORES_AVISO[tipo] || COLORES_AVISO.ok }
    }).showToast();
}

export async function confirmar(titulo, texto, textoBoton) {
    const { isConfirmed } = await Swal.fire({
        title: titulo,
        text: texto,
        icon: "warning",
        showCancelButton: true,
        confirmButtonText: textoBoton,
        cancelButtonText: "Cancelar",
        confirmButtonColor: "#b91c1c"
    });
    return isConfirmed;
}

export async function pedirDatosCompra(total) {
    const { isConfirmed, value } = await Swal.fire({
        title: "Confirmar compra",
        html: `<p>Total a pagar: <strong>${formatearPrecio(total)}</strong></p>
            <input id="compra-nombre" class="swal2-input" placeholder="Nombre y apellido" autocomplete="name">
            <input id="compra-email" class="swal2-input" type="email" placeholder="Email" autocomplete="email">`,
        showCancelButton: true,
        confirmButtonText: "Confirmar compra",
        cancelButtonText: "Volver",
        focusConfirm: false,
        preConfirm: () => {
            const nombre = document.getElementById("compra-nombre").value.trim();
            const email = document.getElementById("compra-email").value.trim();
            const emailValido = /^\S+@\S+\.\S+$/.test(email);
            if (!nombre || !emailValido) {
                Swal.showValidationMessage("Ingresá tu nombre y un email válido.");
                return false;
            }
            return { nombre, email };
        }
    });
    return isConfirmed ? value : null;
}

export function mostrarComprobante({ numero, cliente, items, total }) {
    const detalle = items
        .map(({ nombre, cantidad }) => `<li>${cantidad} x ${escaparHtml(nombre)}</li>`)
        .join("");
    return Swal.fire({
        icon: "success",
        title: "¡Compra confirmada!",
        html: `<p>Pedido <strong>#${numero}</strong> a nombre de ${escaparHtml(cliente.nombre)}.</p>
            <ul class="comprobante">${detalle}</ul>
            <p>Total: <strong>${formatearPrecio(total)}</strong></p>
            <p>Te enviamos el detalle a ${escaparHtml(cliente.email)}.</p>`,
        confirmButtonText: "Seguir comprando"
    });
}

export async function avisarErrorDeCarga() {
    const { isConfirmed } = await Swal.fire({
        icon: "error",
        title: "No pudimos cargar los productos",
        text: "Revisá tu conexión o que exista data/productos.json e intentá de nuevo.",
        showCancelButton: true,
        confirmButtonText: "Reintentar",
        cancelButtonText: "Cerrar"
    });
    return isConfirmed;
}

// ---------- Render ----------
export function mostrarCargando(cargando) {
    listaProductos.setAttribute("aria-busy", String(cargando));
    estado.textContent = cargando ? "Cargando productos..." : "";
}

export function mostrarErrorEnCatalogo() {
    listaProductos.replaceChildren(crearElemento("p", "vacio", "No se pudieron cargar los productos."));
}

export function renderCategorias(categorias) {
    selectorCategoria.replaceChildren(new Option("Todas las categorías", "todas"));
    categorias.forEach((categoria) => selectorCategoria.append(new Option(categoria, categoria)));
}

function crearTarjeta({ id, nombre, precio, categoria, stock }) {
    const tarjeta = crearElemento("article", "tarjeta");
    const accion = crearElemento("div", "accion");
    const cantidad = crearElemento("input", "cantidad");
    const boton = crearElemento("button", "", stock > 0 ? "Agregar" : "Sin stock");

    cantidad.type = "number";
    cantidad.min = 1;
    cantidad.max = stock;
    cantidad.value = 1;
    cantidad.disabled = stock === 0;
    cantidad.setAttribute("aria-label", `Cantidad de ${nombre}`);
    boton.dataset.id = id;
    boton.disabled = stock === 0;
    accion.append(cantidad, boton);

    tarjeta.append(
        crearElemento("p", "categoria", categoria),
        crearElemento("h3", "", nombre),
        crearElemento("p", "precio", formatearPrecio(precio)),
        crearElemento("p", stock > 0 ? "stock" : "stock agotado", stock > 0 ? `Stock: ${stock}` : "Agotado"),
        accion
    );
    return tarjeta;
}

export function renderCatalogo(productos) {
    if (productos.length === 0) {
        listaProductos.replaceChildren(crearElemento("p", "vacio", "No hay productos con esos filtros."));
        return;
    }
    listaProductos.replaceChildren(...productos.map(crearTarjeta));
}

function crearItemCarrito({ id, nombre, precio, cantidad }) {
    const item = crearElemento("li", "item");
    const controles = crearElemento("div", "controles");
    const crearBoton = (texto, accion, etiqueta) => {
        const boton = crearElemento("button", "secundario mini", texto);
        boton.dataset.accion = accion;
        boton.dataset.id = id;
        boton.setAttribute("aria-label", etiqueta);
        return boton;
    };

    controles.append(
        crearBoton("−", "restar", `Restar una unidad de ${nombre}`),
        crearElemento("span", "unidades", String(cantidad)),
        crearBoton("+", "sumar", `Sumar una unidad de ${nombre}`),
        crearBoton("Quitar", "quitar", `Quitar ${nombre} del carrito`)
    );
    item.append(
        crearElemento("span", "nombre", nombre),
        crearElemento("span", "subtotal-item", formatearPrecio(precio * cantidad)),
        controles
    );
    return item;
}

export function renderCarrito(carrito, { subtotal, iva, total }) {
    if (carrito.length === 0) {
        listaCarrito.replaceChildren(crearElemento("li", "vacio", "Todavía no agregaste productos."));
    } else {
        listaCarrito.replaceChildren(...carrito.map(crearItemCarrito));
    }
    seleccionar("#subtotal").textContent = formatearPrecio(subtotal);
    seleccionar("#iva").textContent = formatearPrecio(iva);
    seleccionar("#total").textContent = formatearPrecio(total);
    seleccionar("#btn-finalizar").disabled = carrito.length === 0;
    seleccionar("#btn-vaciar").disabled = carrito.length === 0;
}
