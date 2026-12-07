import { LOAD_ERROR, createMaintenance, getMachines } from "./utils/api.mjs";
import { fillMachineSelect, getParam, lockForm, onFormSubmit, setFlash, today } from "./utils/helpers.mjs";

const maintenanceForm = document.getElementById("maintenance-register-form")

if (!maintenanceForm) {
    throw new Error("No se encontró el formulario de registro de mantenimiento.")
}

const { maquina, fecha, horometro } = maintenanceForm.elements
let machines = []

// Propone como horómetro el valor actual de la máquina seleccionada.
const syncHorometro = () => {
    const machine = machines.find((m) => m.codigo === maquina.value)
    if (machine) horometro.value = machine.horometro
}

fecha.value = today()
fecha.max = today()
maquina.addEventListener("change", syncHorometro)

onFormSubmit(maintenanceForm, async (data) => {
    await createMaintenance(data)
    setFlash("Mantenimiento registrado.")
    window.location.href = `./machine.html?id=${encodeURIComponent(data.maquina)}`
})

try {
    machines = await getMachines()
    if (!fillMachineSelect(maquina, machines, getParam("maquina"))) {
        lockForm(maintenanceForm, "Aún no hay máquinas registradas.")
    }
    syncHorometro()
} catch {
    lockForm(maintenanceForm, LOAD_ERROR)
}
