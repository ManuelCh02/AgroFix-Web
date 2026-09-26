import { localStorageFn } from "./utils/localstorage-functions.mjs";
import { fillMachineSelect, getParam, lockForm, today } from "./utils/helpers.mjs";

const maintenanceForm = document.getElementById("maintenance-register-form")

if (!maintenanceForm) {
    throw new Error("No se encontró el formulario de registro de mantenimiento.")
}

const { getMachines, getMachine, setMaintenance } = localStorageFn()
const { maquina, fecha, horometro } = maintenanceForm.elements

const syncHorometro = () => {
    const machine = getMachine(maquina.value)
    if (machine) horometro.value = machine.horometro
}

if (!fillMachineSelect(maquina, getMachines(), getParam("maquina"))) {
    lockForm(maintenanceForm, "Aún no hay máquinas registradas.")
}

fecha.value = today()
fecha.max = today()
syncHorometro()
maquina.addEventListener("change", syncHorometro)

maintenanceForm.addEventListener("submit", (e) => {
    e.preventDefault()

    const data = Object.fromEntries(new FormData(maintenanceForm))
    setMaintenance(data)
    window.location.href = `./maquina.html?id=${encodeURIComponent(data.maquina)}`
})
