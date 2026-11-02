import { LOAD_ERROR, getFailures, getMachines, getMaintenances } from "./utils/api.mjs";
import { escapeHTML, formatHours, plural } from "./utils/helpers.mjs";
import { getMachineSummary } from "./utils/machine-status.mjs";

const machinesListNode = document.getElementById("machines-list-container")
const searchForm = document.getElementById("machines-search-form")

if (!machinesListNode || !searchForm) {
    throw new Error("No se encontró el listado de máquinas.")
}

let summaries = []

function maintText({ restantes }) {
    return restantes > 0 ? `Mant: faltan ${formatHours(restantes)} h` : `Mant: vencido hace ${formatHours(-restantes)} h`
}

function renderCard({ machine, openFailures, maint, status }) {
    const codigo = escapeHTML(machine.codigo)

    return `
        <li>
            <article class="card card--link">
                <header class="card__header">
                    <span class="badge badge--code">${codigo}</span>
                    <span class="badge badge--${status.tone}">${status.label}</span>
                </header>
                <h3 class="card__title">
                    <a class="card__link" href="./machine.html?id=${encodeURIComponent(machine.codigo)}">${escapeHTML(machine.nombre)}</a>
                </h3>
                <p class="card__text">${openFailures.length ? plural(openFailures.length, "falla abierta", "fallas abiertas") : "Sin fallas abiertas"}</p>
                <div class="maquinas__card-stats">
                    <span class="maquinas__card-hours">${formatHours(maint.horometro)} h</span>
                    <span class="maquinas__card-maint">${maintText(maint)}</span>
                </div>
                <div class="progress" role="progressbar" aria-label="Avance hacia el próximo mantenimiento"
                    aria-valuemin="0" aria-valuemax="100" aria-valuenow="${maint.progreso}">
                    <span class="progress__fill" style="--progress: ${maint.progreso}%"></span>
                </div>
            </article>
        </li>`
}

function render(query = "") {
    const term = query.trim().toLowerCase()
    const filtered = summaries.filter(({ machine }) =>
        machine.codigo.toLowerCase().includes(term) || machine.nombre.toLowerCase().includes(term)
    )

    if (!summaries.length) {
        machinesListNode.innerHTML = `<li class="empty-state">Aún no hay máquinas registradas. <a href="./register-machine.html">Registrar máquina</a></li>`
    } else if (!filtered.length) {
        machinesListNode.innerHTML = `<li class="empty-state">No hay máquinas que coincidan con "${escapeHTML(query)}".</li>`
    } else {
        machinesListNode.innerHTML = filtered.map(renderCard).join("")
    }
}

searchForm.addEventListener("submit", (e) => e.preventDefault())
searchForm.elements.q.addEventListener("input", (e) => render(e.target.value))

try {
    const [machines, failures, maintenances] = await Promise.all([getMachines(), getFailures(), getMaintenances()])
    summaries = machines.map((m) => getMachineSummary(m, { failures, maintenances }))
    render()
} catch {
    machinesListNode.innerHTML = `<li class="empty-state">${LOAD_ERROR}</li>`
}
