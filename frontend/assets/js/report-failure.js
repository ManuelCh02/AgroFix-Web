import { LOAD_ERROR, createFailure, getMachines } from "./utils/api.mjs";
import { fillMachineSelect, getParam, lockForm, onFormSubmit, setFlash, today } from "./utils/helpers.mjs";

const failureForm = document.getElementById("failure-report-form")

if (!failureForm) {
    throw new Error("No se encontró el formulario de reporte de fallas.")
}

onFormSubmit(failureForm, async (data) => {
    await createFailure({ ...data, fecha: today() })
    setFlash(data.detenida === "si" ? "Falla reportada. La máquina quedó detenida." : "Falla reportada.")
    window.location.href = "./failures.html"
})

try {
    if (!fillMachineSelect(failureForm.elements.maquina, await getMachines(), getParam("maquina"))) {
        lockForm(failureForm, "Aún no hay máquinas registradas.")
    }
} catch {
    lockForm(failureForm, LOAD_ERROR)
}
