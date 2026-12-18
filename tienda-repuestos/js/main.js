import { leerStorage, guardarStorage, borrarStorage, vaciarStorage } from "./storage.js";
import {
    mostrarAviso, confirmar, pedirDatosCompra, mostrarComprobante, avisarErrorDeCarga,
    mostrarCargando, mostrarErrorEnCatalogo, renderCategorias, renderCatalogo, renderCarrito
} from "./ui.js";

const URL_PRODUCTOS = "./data/productos.json";
const CLAVE_CATALOGO = "catalogo";
const CLAVE_CARRITO = "carrito";
const TASA_IVA = 0.21;

let catalogo = [];
let carrito = [];
const filtros = { texto: "", categoria: "todas", precioMaximo: null };

// ---------- Datos ----------
async function obtenerProductos() {
    const respuesta = await fetch(URL_PRODUCTOS);
    if (!respuesta.ok) throw new Error(`Error ${respuesta.status} al pedir ${URL_PRODUCTOS}`);
    return await respuesta.json();
}

async function cargarTienda() {
    mostrarCargando(true);
    try {
        const productosDelJson = await obtenerProductos();
        catalogo = leerStorage(CLAVE_CATALOGO, null) || productosDelJson;
        carrito = leerStorage(CLAVE_CARRITO, []);
        renderCategorias([...new Set(catalogo.map(({ categoria }) => categoria))]);
        actualizarVista();
    } catch (error) {
        mostrarErrorEnCatalogo();
        const quiereReintentar = await avisarErrorDeCarga();
        if (quiereReintentar) cargarTienda();
    } finally {
        mostrarCargando(false);
    }
}

// ---------- Cálculos ----------
function calcularTotales(items) {
    const subtotal = items.reduce((acumulado, { precio, cantidad }) => acumulado + precio * cantidad, 0);
    const iva = Math.round(subtotal * TASA_IVA);
    return { subtotal, iva, total: subtotal + iva };
}

function filtrarCatalogo(productos, { texto, categoria, precioMaximo }) {
    return productos.filter(({ nombre, categoria: categoriaProducto, precio }) => {
        const coincideTexto = nombre.toLowerCase().includes(texto.toLowerCase());
        const coincideCategoria = categoria === "todas" || categoriaProducto === categoria;
        const entraEnPrecio = precio <= (precioMaximo || Infinity);
        return coincideTexto && coincideCategoria && entraEnPrecio;
    });
}

// ---------- Carrito ----------
function agregarAlCarrito(id, cantidad) {
    const producto = catalogo.find((item) => item.id === id);
    if (!producto) throw new Error("El producto no existe.");
    if (!Number.isInteger(cantidad) || cantidad < 1) throw new Error("La cantidad no es válida.");

    const itemEnCarrito = carrito.find((item) => item.id === id);
    const cantidadFinal = (itemEnCarrito?.cantidad || 0) + cantidad;
    if (cantidadFinal > producto.stock) {
        throw new Error(`Stock insuficiente. Disponible: ${producto.stock}`);
    }

    if (itemEnCarrito) {
        itemEnCarrito.cantidad = cantidadFinal;
    } else {
        const { nombre, precio } = producto;
        carrito.push({ id, nombre, precio, cantidad });
    }
    return producto.nombre;
}

function cambiarCantidad(id, variacion) {
    const itemEnCarrito = carrito.find((item) => item.id === id);
    const { stock } = catalogo.find((producto) => producto.id === id);
    const nuevaCantidad = itemEnCarrito.cantidad + variacion;

    if (nuevaCantidad > stock) throw new Error(`Stock insuficiente. Disponible: ${stock}`);
    if (nuevaCantidad < 1) {
        quitarDelCarrito(id);
    } else {
        itemEnCarrito.cantidad = nuevaCantidad;
    }
}

function quitarDelCarrito(id) {
    carrito = carrito.filter((item) => item.id !== id);
}

async function vaciarCarrito() {
    const confirmado = await confirmar("¿Vaciar carrito?", "Se van a quitar todos los productos.", "Sí, vaciar");
    if (!confirmado) return;
    carrito = [];
    borrarStorage(CLAVE_CARRITO);
    mostrarAviso("Carrito vaciado.");
}

async function finalizarCompra() {
    if (carrito.length === 0) {
        mostrarAviso("Agregá productos antes de comprar.", "error");
        return;
    }
    const { total } = calcularTotales(carrito);
    const cliente = await pedirDatosCompra(total);
    if (!cliente) return;

    carrito.forEach(({ id, cantidad }) => {
        const producto = catalogo.find((item) => item.id === id);
        producto.stock -= cantidad;
    });
    const pedido = { numero: Date.now(), cliente, items: carrito, total };

    carrito = [];
    borrarStorage(CLAVE_CARRITO);
    guardarStorage(CLAVE_CATALOGO, catalogo);
    actualizarVista();
    await mostrarComprobante(pedido);
}

async function reiniciarTienda() {
    const confirmado = await confirmar(
        "¿Restablecer la tienda?",
        "Se borran el carrito y los cambios de stock guardados.",
        "Sí, restablecer"
    );
    if (!confirmado) return;
    vaciarStorage();
    await cargarTienda();
    mostrarAviso("Tienda restablecida.");
}

// ---------- Vista ----------
function actualizarVista() {
    carrito.length > 0 ? guardarStorage(CLAVE_CARRITO, carrito) : borrarStorage(CLAVE_CARRITO);
    renderCatalogo(filtrarCatalogo(catalogo, filtros));
    renderCarrito(carrito, calcularTotales(carrito));
}

function ejecutarAccion(accion) {
    try {
        accion();
    } catch (error) {
        mostrarAviso(error.message, "error");
    } finally {
        actualizarVista();
    }
}

// ---------- Eventos ----------
document.querySelector("#lista-productos").addEventListener("click", (evento) => {
    const boton = evento.target.closest("button[data-id]");
    if (!boton) return;
    const cantidad = Number(boton.closest(".tarjeta").querySelector(".cantidad").value);
    ejecutarAccion(() => {
        const nombre = agregarAlCarrito(Number(boton.dataset.id), cantidad);
        mostrarAviso(`Agregaste ${cantidad} x ${nombre} al carrito.`);
    });
});

document.querySelector("#lista-carrito").addEventListener("click", (evento) => {
    const boton = evento.target.closest("button[data-accion]");
    if (!boton) return;
    const { accion, id } = boton.dataset;
    const acciones = {
        sumar: () => cambiarCantidad(Number(id), 1),
        restar: () => cambiarCantidad(Number(id), -1),
        quitar: () => quitarDelCarrito(Number(id))
    };
    ejecutarAccion(acciones[accion]);
});

document.querySelector("#btn-finalizar").addEventListener("click", finalizarCompra);
document.querySelector("#btn-vaciar").addEventListener("click", async () => {
    await vaciarCarrito();
    actualizarVista();
});
document.querySelector("#btn-reiniciar").addEventListener("click", reiniciarTienda);

document.querySelector("#buscador").addEventListener("input", ({ target }) => {
    filtros.texto = target.value.trim();
    actualizarVista();
});
document.querySelector("#filtro-categoria").addEventListener("change", ({ target }) => {
    filtros.categoria = target.value;
    actualizarVista();
});
document.querySelector("#precio-maximo").addEventListener("input", ({ target }) => {
    filtros.precioMaximo = Number(target.value) || null;
    actualizarVista();
});

cargarTienda();
