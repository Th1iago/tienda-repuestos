export function leerStorage(clave, valorPorDefecto) {
    try {
        return JSON.parse(localStorage.getItem(clave)) || valorPorDefecto;
    } catch (error) {
        return valorPorDefecto;
    }
}

export const guardarStorage = (clave, datos) => localStorage.setItem(clave, JSON.stringify(datos));

export const borrarStorage = (clave) => localStorage.removeItem(clave);

export const vaciarStorage = () => localStorage.clear();
