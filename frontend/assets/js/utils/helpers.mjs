export const SISTEMAS = {
    motor: "Motor",
    electrico: "Eléctrico",
    hidraulico: "Hidráulico",
    transmision: "Transmisión",
    "bomba-boquillas": "Bomba y boquillas",
    "frenos-direccion": "Frenos y dirección",
    "llantas-rodaje": "Llantas y rodaje",
    estructura: "Estructura y chasis",
    otro: "Otro",
}

export const SEVERIDADES = {
    leve: { label: "Leve", tone: "info" },
    moderada: { label: "Moderada", tone: "warn" },
    critica: { label: "Crítica", tone: "danger" },
}

export const escapeHTML = (str) =>
    String(str ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]))

export const getParam = (name) => new URLSearchParams(window.location.search).get(name)

const pad = (n) => String(n).padStart(2, "0")

export function today() {
    const d = new Date()
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function nowTime() {
    const d = new Date()
    return `${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function parseDate(value) {
    const [y, m, d] = String(value).split("-").map(Number)
    return new Date(y, m - 1, d)
}

const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"]

export function formatDate(value) {
    if (!value) return ""
    const date = parseDate(value)
    return `${date.getDate()} ${MESES[date.getMonth()]}`
}

export const formatHours = (value) =>
    new Intl.NumberFormat("es-CO", { maximumFractionDigits: 1 }).format(Number(value) || 0)

export const plural = (n, singular, pluralForm) => `${n} ${n === 1 ? singular : pluralForm}`

export function fillMachineSelect(select, machines, selected) {
    if (!machines.length) {
        select.innerHTML = `<option value="" disabled selected>Registra una máquina primero</option>`
        return false
    }

    const options = machines.map((m) =>
        `<option value="${escapeHTML(m.codigo)}">${escapeHTML(m.codigo)} · ${escapeHTML(m.nombre)}</option>`
    ).join("")

    select.innerHTML = `<option value="" disabled selected>Selecciona una máquina</option>${options}`
    if (selected && machines.some((m) => m.codigo === selected)) select.value = selected
    return true
}

export function lockForm(form, message) {
    form.querySelectorAll("input, select, textarea, button").forEach((el) => (el.disabled = true))
    form.querySelector(".panel__body").insertAdjacentHTML("afterbegin", `<p class="empty-state">${escapeHTML(message)}</p>`)
}

// Envía el formulario de forma asíncrona: bloquea el botón para evitar registros
// duplicados y muestra en el formulario el error que devuelva el servidor.
export function onFormSubmit(form, action) {
    form.addEventListener("submit", async (e) => {
        e.preventDefault()

        const button = form.querySelector('button[type="submit"]')
        form.querySelector("[data-form-error]")?.remove()
        button.disabled = true

        try {
            await action(Object.fromEntries(new FormData(form)))
        } catch (error) {
            form.querySelector(".panel__body").insertAdjacentHTML("afterbegin",
                `<p class="empty-state" role="alert" data-form-error>${escapeHTML(error.message)}</p>`)
            form.querySelector("[data-form-error]").scrollIntoView({ block: "center" })
            button.disabled = false
        }
    })
}

// Las notificaciones se exponen desde aquí porque todas las páginas importan este módulo;
// así cualquier página muestra el mensaje pendiente que dejó la anterior.
export { setFlash, showToast } from "./toast.mjs"

export const formatMoney = (value) =>
    new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 }).format(Number(value) || 0)
