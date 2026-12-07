import { LOAD_ERROR, getFailures } from "./utils/api.mjs";
import { SEVERIDADES, SISTEMAS, escapeHTML, formatDate } from "./utils/helpers.mjs";

const failuresListNode = document.getElementById("failures-list")
const listTitleNode = document.getElementById("fallas-list-title")
const filterButtons = document.querySelectorAll("[data-estado]")
const filterForm = document.getElementById("failures-filter-form")

if (!failuresListNode || !listTitleNode || !filterButtons.length || !filterForm) {
    throw new Error("No se encontró el listado de fallas.")
}

let failures = []
// Filtros activos: estado (botones), texto buscado y severidad.
const filters = { estado: "abierta", q: "", severidad: "" }

function renderCard(failure) {
    const severidad = SEVERIDADES[failure.severidad] ?? SEVERIDADES.leve
    const abierta = failure.estado === "abierta"

    return `
        <li>
            <article class="card">
                <header class="card__header">
                    <span class="badge badge--code">${escapeHTML(failure.maquina)}</span>
                    <span class="badge badge--${abierta ? severidad.tone : "ok"}">${abierta ? severidad.label : "Resuelta"}</span>
                </header>
                <h3 class="card__title">${escapeHTML(SISTEMAS[failure.sistema] ?? failure.sistema)}</h3>
                <p class="card__text">${escapeHTML(failure.maquinaNombre)}</p>
                <p class="card__text fallas__card-description">${escapeHTML(abierta ? failure.descripcion : failure.resolucion.solucion)}</p>
                <p class="fallas__card-meta">
                    <time datetime="${escapeHTML(failure.fecha)}">${formatDate(failure.fecha)}</time>
                    <span aria-hidden="true">·</span>
                    ${abierta
                        ? `Detenida: ${failure.detenida ? "Sí" : "No"}`
                        : `Resuelta el ${formatDate(failure.resolucion.fecha)}`}
                </p>
                ${abierta ? `<a class="btn btn--primary fallas__card-btn" href="./resolve-failure.html?id=${encodeURIComponent(failure.id)}">Resolver falla</a>` : ""}
            </article>
        </li>`
}

// Aplica la búsqueda y la severidad; el estado se filtra aparte para poder contar cada pestaña.
function matchesSearch(failure) {
    const term = filters.q.trim().toLowerCase()
    const text = `${failure.maquina} ${failure.maquinaNombre} ${failure.descripcion} ${SISTEMAS[failure.sistema] ?? ""}`.toLowerCase()

    return (!term || text.includes(term)) && (!filters.severidad || failure.severidad === filters.severidad)
}

function render() {
    const matching = failures.filter(matchesSearch)
    const filtered = matching.filter((f) => f.estado === filters.estado)
    const label = filters.estado === "abierta" ? "abiertas" : "resueltas"
    const hasFilters = filters.q.trim() || filters.severidad

    filterButtons.forEach((btn) => {
        btn.setAttribute("aria-pressed", String(btn.dataset.estado === filters.estado))
        btn.querySelector(".segmented__count").textContent = matching.filter((f) => f.estado === btn.dataset.estado).length
    })

    listTitleNode.textContent = `Fallas ${label}`
    failuresListNode.innerHTML = filtered.length
        ? filtered.map(renderCard).join("")
        : `<li class="empty-state">${hasFilters ? `No hay fallas ${label} que coincidan con los filtros.` : `No hay fallas ${label}.`}</li>`
}

filterButtons.forEach((btn) => btn.addEventListener("click", () => {
    filters.estado = btn.dataset.estado
    render()
}))

filterForm.addEventListener("submit", (e) => e.preventDefault())
filterForm.addEventListener("input", () => {
    filters.q = filterForm.elements.q.value
    filters.severidad = filterForm.elements.severidad.value
    render()
})

try {
    failures = (await getFailures()).sort((a, b) => b.creado - a.creado)
    render()
} catch {
    failuresListNode.innerHTML = `<li class="empty-state">${LOAD_ERROR}</li>`
}
