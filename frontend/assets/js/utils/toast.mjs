// Notificaciones emergentes (toast) para confirmar las acciones del usuario.
// Como los formularios redirigen a otra página al guardar, el mensaje se deja en
// sessionStorage ("flash") y se muestra al cargar la página de destino.
const FLASH_KEY = "agrofix:flash"
const DURATION_MS = 4000

let region = null

// Contenedor único con aria-live para que los lectores de pantalla anuncien el mensaje.
function getRegion() {
    if (!region) {
        region = document.createElement("div")
        region.className = "toast-region"
        region.setAttribute("role", "status")
        region.setAttribute("aria-live", "polite")
        document.body.append(region)
    }
    return region
}

export function showToast(message, tone = "ok") {
    const toast = document.createElement("p")
    toast.className = `toast toast--${tone}`
    toast.textContent = message
    getRegion().append(toast)

    setTimeout(() => {
        toast.classList.add("toast--leaving")
        toast.addEventListener("animationend", () => toast.remove(), { once: true })
    }, DURATION_MS)
}

// Guarda el mensaje para mostrarlo en la siguiente página.
export function setFlash(message, tone = "ok") {
    sessionStorage.setItem(FLASH_KEY, JSON.stringify({ message, tone }))
}

function showPendingFlash() {
    const raw = sessionStorage.getItem(FLASH_KEY)
    if (!raw) return
    sessionStorage.removeItem(FLASH_KEY)

    try {
        const { message, tone } = JSON.parse(raw)
        showToast(message, tone)
    } catch {
        // Un valor dañado en sessionStorage simplemente se descarta.
    }
}

showPendingFlash()
