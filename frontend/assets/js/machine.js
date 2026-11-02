import { LOAD_ERROR, deleteMachine, getFailures, getMachine, getMaintenances, getUses } from "./utils/api.mjs";
import { SEVERIDADES, SISTEMAS, escapeHTML, formatDate, formatHours, getParam } from "./utils/helpers.mjs";
import { getMachineSummary } from "./utils/machine-status.mjs";

const nodes = {
    badges: document.getElementById("maquina-badges"),
    name: document.getElementById("maquina-nombre"),
    actions: document.getElementById("maquina-actions"),
    stats: document.getElementById("maquina-stats"),
    history: document.getElementById("maquina-history"),
    timeline: document.getElementById("maquina-timeline"),
    edit: document.getElementById("maquina-edit"),
    delete: document.getElementById("maquina-delete"),
}

if (Object.values(nodes).some((node) => !node)) {
    throw new Error("No se encontraron los elementos del detalle de máquina.")
}

const icon = (type) => document.getElementById(`icon-${type}`).innerHTML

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
        fecha: maintenance.fecha,
        creado: maintenance.creado,
        badges: `<span class="badge badge--info">Mantenimiento</span>`,
        title: `Mantenimiento ${maintenance.tipo}`,
        meta: `${maintenance.trabajos} · a las ${formatHours(maintenance.horometro)} h`,
    }
}

// Une usos, fallas y mantenimientos en un solo historial, del más reciente al más antiguo.
function renderTimeline(uses, failures, maintenances) {
    const events = [
        ...uses.map(useEvent),
        ...failures.map(failureEvent),
        ...maintenances.map(maintenanceEvent),
    ].sort((a, b) => b.fecha.localeCompare(a.fecha) || b.creado - a.creado)

    nodes.timeline.innerHTML = events.length
        ? events.map((event) => `
            <li class="timeline__item">
                <span class="timeline__marker timeline__marker--${event.type}">${icon(event.type)}</span>
                <article class="timeline__content">
                    <header class="timeline__header">
                        ${event.badges}
                        <time class="timeline__date" datetime="${escapeHTML(event.fecha)}">${formatDate(event.fecha)}</time>
                    </header>
                    <h3 class="timeline__title">${escapeHTML(event.title)}</h3>
                    <p class="timeline__meta">${escapeHTML(event.meta)}</p>
                </article>
            </li>`).join("")
        : `<li class="empty-state">Sin registros todavía.</li>`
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

    // La eliminación borra también el historial, por eso se pide confirmación.
    nodes.delete.addEventListener("click", async () => {
        if (!window.confirm(`¿Eliminar ${machine.codigo} y todo su historial? Esta acción no se puede deshacer.`)) return

        try {
            await deleteMachine(machine.codigo)
            window.location.href = "./machines.html"
        } catch (error) {
            window.alert(error.message)
        }
    })

    renderStats(summary)
    renderTimeline(uses, failures, maintenances)
}

try {
    const machine = await getMachine(getParam("id"))

    if (machine) {
        await renderMachine(machine)
    } else {
        document.title = "AgroFix | Máquina no encontrada"
        renderMissing("Máquina no encontrada")
    }
} catch {
    renderMissing(LOAD_ERROR)
}
