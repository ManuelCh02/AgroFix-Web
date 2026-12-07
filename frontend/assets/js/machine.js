import { LOAD_ERROR, deleteMachine, deleteMaintenance, deleteUse, getFailures, getMachine, getMaintenances, getUses } from "./utils/api.mjs";
import { SEVERIDADES, SISTEMAS, escapeHTML, formatDate, formatHours, getParam, setFlash, showToast } from "./utils/helpers.mjs";
import { getMachineSummary } from "./utils/machine-status.mjs";

const nodes = {
    badges: document.getElementById("maquina-badges"),
    name: document.getElementById("maquina-nombre"),
    actions: document.getElementById("maquina-actions"),
    stats: document.getElementById("maquina-stats"),
    history: document.getElementById("maquina-history"),
    timeline: document.getElementById("maquina-timeline"),
    filter: document.getElementById("maquina-filter"),
    edit: document.getElementById("maquina-edit"),
    delete: document.getElementById("maquina-delete"),
}

if (Object.values(nodes).some((node) => !node)) {
    throw new Error("No se encontraron los elementos del detalle de máquina.")
}

const icon = (type) => document.getElementById(`icon-${type}`).innerHTML

const machineCode = getParam("id")
let events = []
let activeType = "todo"

function renderStats({ maint }) {
    const maintValue = maint.vencido ? `Vencido hace ${formatHours(-maint.restantes)} h` : `Faltan ${formatHours(maint.restantes)} h`

    nodes.stats.innerHTML = `
        <div class="stat">
            <dt class="stat__label">Horas totales</dt>
            <dd class="stat__value">${formatHours(maint.horometro)} h</dd>
            <dd class="stat__hint">Según horómetro</dd>
        </div>
        <div class="stat">
            <dt class="stat__label">Próximo mantenimiento</dt>
            <dd class="stat__value">${maintValue}</dd>
            <dd class="stat__hint">A las ${formatHours(maint.proximo)} h · cada ${formatHours(maint.intervalo)} h</dd>
            <dd class="stat__progress">
                <div class="progress" role="progressbar" aria-label="Avance hacia el próximo mantenimiento"
                    aria-valuemin="0" aria-valuemax="100" aria-valuenow="${maint.progreso}">
                    <span class="progress__fill" style="--progress: ${maint.progreso}%"></span>
                </div>
            </dd>
        </div>`
}

function useEvent(use) {
    return {
        type: "uso",
        id: use.id,
        deletable: true,
        fecha: use.fecha,
        creado: use.creado,
        badges: `<span class="badge badge--ok">Uso</span>`,
        title: `${formatHours(use.horas)} h de uso`,
        meta: `Inicio ${use.inicio} · ${use.comentario || "Sin novedades"}`,
    }
}

function failureEvent(failure) {
    const severidad = SEVERIDADES[failure.severidad] ?? SEVERIDADES.leve
    const abierta = failure.estado === "abierta"

    return {
        type: "falla",
        fecha: failure.fecha,
        creado: failure.creado,
        badges: `<span class="badge badge--danger">Falla</span>
            <span class="badge badge--${abierta ? "warn" : "ok"}">${abierta ? "Abierta" : "Resuelta"}</span>`,
        title: SISTEMAS[failure.sistema] ?? failure.sistema,
        meta: `${severidad.label} · ${abierta ? failure.descripcion : `Resuelta el ${formatDate(failure.resolucion.fecha)}`}`,
    }
}

function maintenanceEvent(maintenance) {
    return {
        type: "mant",
        id: maintenance.id,
        deletable: true,
        fecha: maintenance.fecha,
        creado: maintenance.creado,
        badges: `<span class="badge badge--info">Mantenimiento</span>`,
        title: `Mantenimiento ${maintenance.tipo}`,
        meta: `${maintenance.trabajos} · a las ${formatHours(maintenance.horometro)} h`,
    }
}

// Une usos, fallas y mantenimientos en un solo historial, del más reciente al más antiguo.
function buildEvents(uses, failures, maintenances) {
    return [
        ...uses.map(useEvent),
        ...failures.map(failureEvent),
        ...maintenances.map(maintenanceEvent),
    ].sort((a, b) => b.fecha.localeCompare(a.fecha) || b.creado - a.creado)
}

// Los usos y mantenimientos se pueden eliminar si se registraron por error. Las fallas
// no, porque su resolución cambia el estado de la máquina y deben quedar en el historial.
function deleteButton(event) {
    if (!event.deletable) return ""
    const label = event.type === "uso" ? "uso" : "mantenimiento"
    return `<button class="timeline__delete" type="button" data-delete="${event.type}" data-id="${event.id}">Eliminar ${label}</button>`
}

function renderTimeline() {
    const visible = activeType === "todo" ? events : events.filter((event) => event.type === activeType)

    nodes.filter.querySelectorAll("[data-type]").forEach((btn) => {
        btn.setAttribute("aria-pressed", String(btn.dataset.type === activeType))
    })

    nodes.timeline.innerHTML = visible.length
        ? visible.map((event) => `
            <li class="timeline__item">
                <span class="timeline__marker timeline__marker--${event.type}">${icon(event.type)}</span>
                <article class="timeline__content">
                    <header class="timeline__header">
                        ${event.badges}
                        <time class="timeline__date" datetime="${escapeHTML(event.fecha)}">${formatDate(event.fecha)}</time>
                    </header>
                    <h3 class="timeline__title">${escapeHTML(event.title)}</h3>
                    <p class="timeline__meta">${escapeHTML(event.meta)}</p>
                    ${deleteButton(event)}
                </article>
            </li>`).join("")
        : `<li class="empty-state">${events.length ? "No hay registros de este tipo." : "Sin registros todavía."}</li>`
}

function renderMissing(message) {
    nodes.badges.innerHTML = ""
    nodes.name.textContent = message
    nodes.actions.remove()
    nodes.stats.remove()
    nodes.history.remove()
}

async function renderMachine(machine) {
    const [uses, failures, maintenances] = await Promise.all([
        getUses(machine.codigo),
        getFailures(machine.codigo),
        getMaintenances(machine.codigo),
    ])
    const summary = getMachineSummary(machine, { failures, maintenances })
    const param = encodeURIComponent(machine.codigo)

    document.title = `AgroFix | ${machine.nombre}`
    nodes.badges.innerHTML = `
        <span class="badge badge--code">${escapeHTML(machine.codigo)}</span>
        <span class="badge badge--${summary.status.tone}">${summary.status.label}</span>`
    nodes.name.textContent = machine.nombre
    nodes.actions.querySelectorAll("[data-href]").forEach((link) => {
        link.href = `${link.dataset.href}?maquina=${param}`
    })
    nodes.edit.href = `./register-machine.html?id=${param}`

    events = buildEvents(uses, failures, maintenances)
    renderStats(summary)
    renderTimeline()
}

// Consulta de nuevo la máquina: tras eliminar un uso cambian el horómetro y el estado.
async function loadMachine() {
    const machine = await getMachine(machineCode)

    if (machine) {
        await renderMachine(machine)
    } else {
        document.title = "AgroFix | Máquina no encontrada"
        renderMissing("Máquina no encontrada")
    }
}

// La eliminación borra también el historial, por eso se pide confirmación.
nodes.delete.addEventListener("click", async () => {
    if (!window.confirm(`¿Eliminar ${machineCode} y todo su historial? Esta acción no se puede deshacer.`)) return

    try {
        await deleteMachine(machineCode)
        setFlash(`Máquina ${machineCode} eliminada.`)
        window.location.href = "./machines.html"
    } catch (error) {
        showToast(error.message, "error")
    }
})

nodes.filter.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-type]")
    if (!btn) return
    activeType = btn.dataset.type
    renderTimeline()
})

// Delegación de eventos: un solo listener atiende los botones de todo el historial.
nodes.timeline.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-delete]")
    if (!btn) return

    const isUse = btn.dataset.delete === "uso"
    const question = isUse
        ? "¿Eliminar este uso? Sus horas se descontarán del horómetro."
        : "¿Eliminar este mantenimiento? El horómetro de la máquina no cambia."
    if (!window.confirm(question)) return

    btn.disabled = true
    try {
        await (isUse ? deleteUse(btn.dataset.id) : deleteMaintenance(btn.dataset.id))
        await loadMachine()
        showToast(isUse ? "Uso eliminado. Horómetro actualizado." : "Mantenimiento eliminado.")
    } catch (error) {
        btn.disabled = false
        showToast(error.message, "error")
    }
})

try {
    await loadMachine()
} catch {
    renderMissing(LOAD_ERROR)
}
