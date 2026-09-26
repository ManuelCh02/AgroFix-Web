import { localStorageFn } from "./utils/localstorage-functions.mjs";
import { fillMachineSelect, getParam, lockForm, today } from "./utils/helpers.mjs";

const failureForm = document.getElementById("failure-report-form")

if (!failureForm) {
    throw new Error("No se encontró el formulario de reporte de fallas.")
}

const { getMachines, setFailure } = localStorageFn()

if (!fillMachineSelect(failureForm.elements.maquina, getMachines(), getParam("maquina"))) {
    lockForm(failureForm, "Aún no hay máquinas registradas.")
}

failureForm.addEventListener("submit", (e) => {
    e.preventDefault()

    const data = Object.fromEntries(new FormData(failureForm))
    setFailure({ ...data, fecha: today() })
    window.location.href = "./fallas.html"
})
