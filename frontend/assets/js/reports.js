import { LOAD_ERROR, getReport, getReportCsvUrl } from "./utils/api.mjs";
import { SISTEMAS, escapeHTML, formatHours, formatMoney, today } from "./utils/helpers.mjs";

const nodes = {
    periodButtons: document.querySelectorAll("[data-period]"),
    range: document.getElementById("reportes-range"),
    kpis: document.getElementById("reportes-kpis"),
    costs: document.getElementById("reportes-costos"),
    systems: document.getElementById("reportes-sistemas"),
    table: document.getElementById("reportes-tabla"),
    csv: document.getElementById("reportes-csv"),
}

if (!nodes.periodButtons.length || Object.values(nodes).some((node) => !node)) {
    throw new Error("No se encontraron los elementos de la página de reportes.")
}

const SEGMENTS = [
    { key: "preventivo", label: "Mant. preventivo" },
    { key: "correctivo", label: "Mant. correctivo" },
    { key: "reparaciones", label: "Reparación de fallas" },
]

const pad = (n) => String(n).padStart(2, "0")
const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

// Traduce el periodo elegido a un rango de fechas para la API.
function getRange(period) {
    const now = new Date()
    if (period === "30d") {
        const from = new Date(now)
        from.setDate(from.getDate() - 29)
        return { desde: toISO(from), hasta: today() }
    }
    if (period === "all") return { desde: "2000-01-01", hasta: today() }
    return { desde: `${now.getFullYear()}-01-01`, hasta: today() }
}

const formatLongDate = (iso) => {
    const [y, m, d] = iso.split("-").map(Number)
    return new Date(y, m - 1, d).toLocaleDateString("es-CO", { day: "numeric", month: "long", year: "numeric" })
}

function kpi(label, value, hint = "", alert = false) {
    return `
        <div class="kpi">
            <dt class="kpi__label">${label}</dt>
            <dd class="kpi__value">${value}</dd>
            ${hint ? `<dd class="kpi__hint${alert ? " kpi__hint--alert" : ""}">${hint}</dd>` : ""}
        </div>`
}

function renderKpis({ flota, totales }) {
    nodes.kpis.innerHTML = [
        kpi("Máquinas", flota.maquinas, flota.detenidas ? `${flota.detenidas} detenida${flota.detenidas === 1 ? "" : "s"}` : "Todas en servicio", flota.detenidas > 0),
        kpi("Fallas abiertas", flota.fallasAbiertas, flota.fallasCriticas ? `${flota.fallasCriticas} crítica${flota.fallasCriticas === 1 ? "" : "s"}` : "Sin fallas críticas", flota.fallasCriticas > 0),
        kpi("Horas de uso", `${formatHours(totales.horas)} h`, "En el periodo"),
        kpi("Costo total", formatMoney(totales.costo), "Mantenimientos y reparaciones"),
        kpi("Tiempo medio de reparación",
            totales.diasReparacion === null ? "—" : `${formatHours(totales.diasReparacion)} días`,
            `${totales.fallasResueltas} falla${totales.fallasResueltas === 1 ? "" : "s"} resuelta${totales.fallasResueltas === 1 ? "" : "s"}`),
    ].join("")
}

// Barras apiladas: el ancho de cada segmento es proporcional al mayor costo total.
function renderCosts(machines) {
    const withCost = machines.filter((m) => m.total > 0).sort((a, b) => b.total - a.total)
    const max = Math.max(...withCost.map((m) => m.total), 1)

    nodes.costs.innerHTML = withCost.length
        ? withCost.map((m) => `
            <li class="bar">
                <span class="bar__label" title="${escapeHTML(m.nombre)}">${escapeHTML(m.codigo)} · ${escapeHTML(m.nombre)}</span>
                <span class="bar__value">${formatMoney(m.total)}</span>
                <span class="bar__track" role="img" aria-label="${escapeHTML(m.codigo)}: ${SEGMENTS.map((s) => `${s.label} ${formatMoney(m[s.key])}`).join(", ")}">
                    ${SEGMENTS.filter((s) => m[s.key] > 0).map((s) => `
                        <span class="bar__segment bar__segment--${s.key}" style="--w: ${(m[s.key] / max) * 100}%"
                            title="${s.label}: ${formatMoney(m[s.key])}"></span>`).join("")}
                </span>
            </li>`).join("")
        : `<li class="empty-state">No hay costos registrados en este periodo.</li>`
}

function renderSystems(systems) {
    const max = Math.max(...systems.map((s) => s.total), 1)

    nodes.systems.innerHTML = systems.length
        ? systems.map((s) => {
            const name = SISTEMAS[s.sistema] ?? s.sistema
            return `
            <li class="bar">
                <span class="bar__label">${escapeHTML(name)}</span>
                <span class="bar__value">${s.total}</span>
                <span class="bar__track" role="img" aria-label="${escapeHTML(name)}: ${s.total} fallas">
                    <span class="bar__segment bar__segment--single" style="--w: ${(s.total / max) * 100}%"
                        title="${escapeHTML(name)}: ${s.total} falla${s.total === 1 ? "" : "s"}"></span>
                </span>
            </li>`
        }).join("")
        : `<li class="empty-state">No se reportaron fallas en este periodo.</li>`
}

function renderTable(machines, totales) {
    if (!machines.length) {
        nodes.table.innerHTML = `<tr><td colspan="7" class="empty-state">Aún no hay máquinas registradas.</td></tr>`
        return
    }

    nodes.table.innerHTML = machines.map((m) => `
        <tr>
            <td><a href="./machine.html?id=${encodeURIComponent(m.codigo)}">${escapeHTML(m.codigo)}</a> · ${escapeHTML(m.nombre)}</td>
            <td class="num">${formatHours(m.horas)}</td>
            <td class="num">${m.fallas}</td>
            <td class="num">${formatMoney(m.preventivo)}</td>
            <td class="num">${formatMoney(m.correctivo)}</td>
            <td class="num">${formatMoney(m.reparaciones)}</td>
            <td class="num">${formatMoney(m.total)}</td>
        </tr>`).join("") + `
        <tr>
            <td><strong>Total</strong></td>
            <td class="num"><strong>${formatHours(totales.horas)}</strong></td>
            <td class="num"><strong>${machines.reduce((sum, m) => sum + m.fallas, 0)}</strong></td>
            <td class="num"><strong>${formatMoney(totales.preventivo)}</strong></td>
            <td class="num"><strong>${formatMoney(totales.correctivo)}</strong></td>
            <td class="num"><strong>${formatMoney(totales.reparaciones)}</strong></td>
            <td class="num"><strong>${formatMoney(totales.costo)}</strong></td>
        </tr>`
}

async function load(period) {
    const { desde, hasta } = getRange(period)

    nodes.periodButtons.forEach((btn) => btn.setAttribute("aria-pressed", String(btn.dataset.period === period)))
    nodes.csv.href = getReportCsvUrl(desde, hasta)

    try {
        const report = await getReport(desde, hasta)
        nodes.range.textContent = period === "all"
            ? `Todo el historial, hasta el ${formatLongDate(report.periodo.hasta)}`
            : `Del ${formatLongDate(report.periodo.desde)} al ${formatLongDate(report.periodo.hasta)}`
        renderKpis(report)
        renderCosts(report.maquinas)
        renderSystems(report.fallasPorSistema)
        renderTable(report.maquinas, report.totales)
    } catch {
        nodes.range.textContent = LOAD_ERROR
        nodes.kpis.innerHTML = ""
        nodes.costs.innerHTML = nodes.systems.innerHTML = ""
        nodes.table.innerHTML = ""
    }
}

nodes.periodButtons.forEach((btn) => btn.addEventListener("click", () => load(btn.dataset.period)))

load("year")
