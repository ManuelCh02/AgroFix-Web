import { localStorageFn } from "./utils/localstorage-functions.mjs";
import { SEVERIDADES, SISTEMAS, escapeHTML, formatDate } from "./utils/helpers.mjs";

const failuresListNode = document.getElementById("failures-list")
const listTitleNode = document.getElementById("fallas-list-title")
const filterButtons = document.querySelectorAll("[data-estado]")

if (!failuresListNode || !listTitleNode || !filterButtons.length) {
    throw new Error("No se encontró el listado de fallas.")
}

const { getFailures, getMachine } = localStorageFn()
const failures = getFailures().sort((a, b) => b.creado - a.creado)

function renderCard(failure) {
    const severidad = SEVERIDADES[failure.severidad] ?? SEVERIDADES.leve
    const machine = getMachine(failure.maquina)
    const abierta = failure.estado === "abierta"

    return `
        <li>
            <article class="card">
                <header class="card__header">
                    <span class="badge badge--code">${escapeHTML(failure.maquina)}</span>
                    <span class="badge badge--${abierta ? severidad.tone : "ok"}">${abierta ? severidad.label : "Resuelta"}</span>
                </header>
                <h3 class="card__title">${escapeHTML(SISTEMAS[failure.sistema] ?? failure.sistema)}</h3>
                <p class="card__text">${escapeHTML(machine?.nombre ?? "Máquina eliminada")}</p>
                <p class="card__text fallas__card-description">${escapeHTML(abierta ? failure.descripcion : failure.resolucion.solucion)}</p>
                <p class="fallas__card-meta">
                    <time datetime="${escapeHTML(failure.fecha)}">${formatDate(failure.fecha)}</time>
                    <span aria-hidden="true">·</span>
                    ${abierta
                        ? `Detenida: ${failure.detenida ? "Sí" : "No"}`
                        : `Resuelta el ${formatDate(failure.resolucion.fecha)}`}
                </p>
                ${abierta ? `<a class="btn btn--primary fallas__card-btn" href="./resolver-falla.html?id=${encodeURIComponent(failure.id)}">Resolver falla</a>` : ""}
            </article>
        </li>`
}

function render(estado) {
    const filtered = failures.filter((f) => f.estado === estado)
    const label = estado === "abierta" ? "abiertas" : "resueltas"

    filterButtons.forEach((btn) => {
        btn.setAttribute("aria-pressed", String(btn.dataset.estado === estado))
        btn.querySelector(".segmented__count").textContent = failures.filter((f) => f.estado === btn.dataset.estado).length
    })

    listTitleNode.textContent = `Fallas ${label}`
    failuresListNode.innerHTML = filtered.length
        ? filtered.map(renderCard).join("")
        : `<li class="empty-state">No hay fallas ${label}.</li>`
}

filterButtons.forEach((btn) => btn.addEventListener("click", () => render(btn.dataset.estado)))

render("abierta")
