import { LOAD_ERROR, getFailure, resolveFailure } from "./utils/api.mjs";
import { SEVERIDADES, SISTEMAS, escapeHTML, formatDate, getParam, lockForm, onFormSubmit, setFlash, today } from "./utils/helpers.mjs";

const resolveForm = document.getElementById("failure-resolve-form")
const summaryNode = document.getElementById("falla-resumen")

if (!resolveForm || !summaryNode) {
    throw new Error("No se encontró el formulario de resolución de fallas.")
}

function renderFailure(failure) {
    const severidad = SEVERIDADES[failure.severidad] ?? SEVERIDADES.leve

    summaryNode.innerHTML = `
        <header class="card__header">
            <span class="badge badge--code">${escapeHTML(failure.maquina)}</span>
            <span class="badge badge--${severidad.tone}">${severidad.label}</span>
        </header>
        <h2 id="falla-resumen-title" class="card__title">${escapeHTML(SISTEMAS[failure.sistema] ?? failure.sistema)}</h2>
        <p class="card__text">${escapeHTML(failure.descripcion)}</p>
        <p class="card__text">
            Reportada el <time datetime="${escapeHTML(failure.fecha)}">${formatDate(failure.fecha)}</time>
            <span aria-hidden="true">·</span>
            Detenida: ${failure.detenida ? "Sí" : "No"}
        </p>`

    const { fecha } = resolveForm.elements
    fecha.value = today()
    fecha.min = failure.fecha
    fecha.max = today()

    if (failure.estado !== "abierta") {
        lockForm(resolveForm, `Esta falla ya fue resuelta el ${formatDate(failure.resolucion?.fecha)}.`)
    }
}

const failureId = getParam("id")

onFormSubmit(resolveForm, async (data) => {
    await resolveFailure(failureId, data)
    setFlash("Falla marcada como resuelta.")
    window.location.href = "./failures.html"
})

try {
    const failure = await getFailure(failureId)

    if (failure) {
        renderFailure(failure)
    } else {
        summaryNode.remove()
        lockForm(resolveForm, "No se encontró la falla solicitada.")
    }
} catch {
    summaryNode.remove()
    lockForm(resolveForm, LOAD_ERROR)
}
