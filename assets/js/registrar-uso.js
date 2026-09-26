import { localStorageFn } from "./utils/localstorage-functions.mjs";
import { fillMachineSelect, getParam, lockForm, nowTime, today } from "./utils/helpers.mjs";

const useForm = document.getElementById("use-register-form")

if (!useForm) {
    throw new Error("No se encontró el formulario de registro de uso.")
}

const { getMachines, setUse } = localStorageFn()
const { maquina, fecha, inicio, horas } = useForm.elements

if (!fillMachineSelect(maquina, getMachines(), getParam("maquina"))) {
    lockForm(useForm, "Aún no hay máquinas registradas.")
}

fecha.value = today()
fecha.max = today()
inicio.value = nowTime()

useForm.querySelectorAll("[data-step]").forEach((btn) => {
    btn.addEventListener("click", () => {
        btn.dataset.step === "up" ? horas.stepUp() : horas.stepDown()
    })
})

useForm.addEventListener("submit", (e) => {
    e.preventDefault()

    const data = Object.fromEntries(new FormData(useForm))
    setUse(data)
    window.location.href = `./maquina.html?id=${encodeURIComponent(data.maquina)}`
})
