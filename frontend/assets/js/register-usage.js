import { LOAD_ERROR, createUse, getMachines } from "./utils/api.mjs";
import { fillMachineSelect, getParam, lockForm, nowTime, onFormSubmit, setFlash, today } from "./utils/helpers.mjs";

const useForm = document.getElementById("use-register-form")

if (!useForm) {
    throw new Error("No se encontró el formulario de registro de uso.")
}

const { maquina, fecha, inicio, horas } = useForm.elements

fecha.value = today()
fecha.max = today()
inicio.value = nowTime()

useForm.querySelectorAll("[data-step]").forEach((btn) => {
    btn.addEventListener("click", () => {
        btn.dataset.step === "up" ? horas.stepUp() : horas.stepDown()
    })
})

onFormSubmit(useForm, async (data) => {
    await createUse(data)
    setFlash(`Uso de ${data.horas} h registrado. El horómetro se actualizó.`)
    window.location.href = `./machine.html?id=${encodeURIComponent(data.maquina)}`
})

try {
    if (!fillMachineSelect(maquina, await getMachines(), getParam("maquina"))) {
        lockForm(useForm, "Aún no hay máquinas registradas.")
    }
} catch {
    lockForm(useForm, LOAD_ERROR)
}
