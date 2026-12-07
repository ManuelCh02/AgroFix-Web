import { LOAD_ERROR, createMachine, getMachine, updateMachine } from "./utils/api.mjs";
import { getParam, lockForm, onFormSubmit, setFlash } from "./utils/helpers.mjs";

const machineForm = document.getElementById("machine-register-form")

if (!machineForm) {
    throw new Error("No se encontró el formulario de registro de máquinas.")
}

const goToMachine = (codigo) => {
    window.location.href = `./machine.html?id=${encodeURIComponent(codigo)}`
}

// Con el parámetro ?id= la misma página funciona como formulario de modificación.
const editingCode = getParam("id")

async function setupEditMode() {
    const title = "Editar máquina"
    document.title = `AgroFix | ${title}`
    document.querySelector(".panel__title").textContent = title
    machineForm.querySelector('button[type="submit"]').textContent = "Guardar cambios"

    const machine = await getMachine(editingCode)
    if (!machine) {
        lockForm(machineForm, "No se encontró la máquina solicitada.")
        return
    }

    const { elements } = machineForm
    // El código identifica a la máquina y a su historial, por eso no se modifica.
    elements.codigo.value = machine.codigo
    elements.codigo.readOnly = true
    elements.nombre.value = machine.nombre
    elements.tipo.value = machine.tipo
    elements.anio.value = machine.anio ?? ""
    elements.horometro.value = machine.horometro
    elements.intervalo.value = machine.intervalo
    elements.notas.value = machine.notas ?? ""
}

if (editingCode) {
    try {
        await setupEditMode()
    } catch {
        lockForm(machineForm, LOAD_ERROR)
    }
}

onFormSubmit(machineForm, async (data) => {
    const machine = editingCode ? await updateMachine(editingCode, data) : await createMachine(data)
    setFlash(editingCode ? "Cambios guardados." : `Máquina ${machine.codigo} registrada.`)
    goToMachine(machine.codigo)
})
