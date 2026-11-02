// Cliente de la API en PHP: reemplaza a localStorage como capa de datos del frontend.
// La ruta se resuelve desde este módulo para funcionar en cualquier página del sitio.
const API_URL = new URL("../../../../backend/api/", import.meta.url)

// Mensaje genérico para cuando no se pueden cargar los datos de una página.
export const LOAD_ERROR = "No se pudieron cargar los datos. Verifica que Apache y MySQL estén en ejecución."

// Hace la petición HTTP y convierte las respuestas de error en excepciones
// cuyo mensaje, enviado por el backend, se puede mostrar al usuario.
async function request(resource, { method = "GET", params = {}, body } = {}) {
    const url = new URL(`${resource}.php`, API_URL)
    Object.entries(params).forEach(([key, value]) => {
        if (value) url.searchParams.set(key, value)
    })

    const response = await fetch(url, {
        method,
        headers: body ? { "Content-Type": "application/json" } : undefined,
        body: body ? JSON.stringify(body) : undefined,
    })
    const data = await response.json()

    if (!response.ok) {
        const error = new Error(data.error ?? "No se pudo completar la operación.")
        error.status = response.status
        throw error
    }
    return data
}

// Consulta un único registro: devuelve null cuando el servidor responde 404.
async function findOne(resource, params) {
    try {
        return await request(resource, { params })
    } catch (error) {
        if (error.status === 404) return null
        throw error
    }
}

export const getMachines = () => request("machines")
export const getMachine = (code) => code ? findOne("machines", { code }) : Promise.resolve(null)
export const createMachine = (body) => request("machines", { method: "POST", body })
export const updateMachine = (code, body) => request("machines", { method: "PUT", params: { code }, body })
export const deleteMachine = (code) => request("machines", { method: "DELETE", params: { code } })

export const getUses = (machine) => request("usage-records", { params: { machine } })
export const createUse = (body) => request("usage-records", { method: "POST", body })

export const getFailures = (machine) => request("failures", { params: { machine } })
export const getFailure = (id) => id ? findOne("failures", { id }) : Promise.resolve(null)
export const createFailure = (body) => request("failures", { method: "POST", body })
export const resolveFailure = (id, body) => request("failures", { method: "PUT", params: { id }, body })

export const getMaintenances = (machine) => request("maintenances", { params: { machine } })
export const createMaintenance = (body) => request("maintenances", { method: "POST", body })
