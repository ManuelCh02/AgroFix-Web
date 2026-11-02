import { LOAD_ERROR, getFailures, getMachines, getMaintenances } from "./utils/api.mjs";
import { escapeHTML, formatHours, today } from "./utils/helpers.mjs";
import { getMachineSummary } from "./utils/machine-status.mjs";

const dateNode = document.getElementById("index-date")
const reviewListNode = document.getElementById("review-list")
const reviewCounterNode = document.getElementById("review-counter")

if (!dateNode || !reviewListNode || !reviewCounterNode) {
    throw new Error("No se encontraron los elementos de la página de inicio.")
}

const now = new Date()
const weekday = now.toLocaleDateString("es-CO", { weekday: "long" })
dateNode.dateTime = today()
dateNode.textContent = `${weekday[0].toUpperCase()}${weekday.slice(1)} ${now.toLocaleDateString("es-CO", { day: "numeric", month: "long" })}`

function getReview({ machine, openFailures, maint }) {
    const critica = openFailures.some((f) => f.severidad === "critica")

    if (machine.detenida || critica) {
        return { label: "Urgente", tone: "danger", text: machine.detenida ? "Máquina detenida por falla" : "Falla crítica abierta", priority: 0 }
    }
    if (openFailures.length) {
        return { label: "Falla", tone: "warn", text: openFailures.length === 1 ? "Falla abierta" : `${openFailures.length} fallas abiertas`, priority: 1 }
    }
    if (maint.vencido) {
        return { label: "Mantenimiento", tone: "warn", text: `Mantenimiento vencido hace ${formatHours(-maint.restantes)} h`, priority: 2 }
    }
    if (maint.cercano) {
        return { label: "Mantenimiento", tone: "info", text: `Faltan ${formatHours(maint.restantes)} h para mantenimiento`, priority: 3 }
    }
    return null
}

// Consulta los datos y arma la lista de máquinas que requieren atención, por prioridad.
async function loadReviews() {
    const [machines, failures, maintenances] = await Promise.all([getMachines(), getFailures(), getMaintenances()])

    return machines
        .map((m) => ({ machine: m, review: getReview(getMachineSummary(m, { failures, maintenances })) }))
        .filter(({ review }) => review)
        .sort((a, b) => a.review.priority - b.review.priority)
}

function renderReviews(reviews) {
    reviewCounterNode.textContent = reviews.length
    reviewCounterNode.setAttribute("aria-label", `${reviews.length} ${reviews.length === 1 ? "máquina" : "máquinas"}`)

    reviewListNode.innerHTML = reviews.length
        ? reviews.map(({ machine, review }) => `
            <li>
                <article class="card card--link">
                    <header class="card__header">
                        <span class="badge badge--code">${escapeHTML(machine.codigo)}</span>
                        <span class="badge badge--${review.tone}">${review.label}</span>
                    </header>
                    <h3 class="card__title">
                        <a class="card__link" href="./pages/machine.html?id=${encodeURIComponent(machine.codigo)}">${escapeHTML(machine.nombre)}</a>
                    </h3>
                    <p class="card__text">${review.text}</p>
                </article>
            </li>`).join("")
        : `<li class="empty-state">Todas las máquinas están al día.</li>`
}

try {
    renderReviews(await loadReviews())
} catch {
    reviewListNode.innerHTML = `<li class="empty-state">${LOAD_ERROR}</li>`
}
