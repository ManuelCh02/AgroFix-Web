import { localStorageFn, REGISTER_MACHINE } from "./utils/localstorage-functions.mjs";

const machineForm = document.getElementById("machine-register-form")

if (!machineForm) {
    throw new Error("No se encontró el formulario de registro de máquinas.")
}

const { setMachineList } = localStorageFn()

machineForm.addEventListener("submit", (e) => {
    e.preventDefault()

    const data = Object.fromEntries(new FormData(machineForm))
    setMachineList(REGISTER_MACHINE, data)
    machineForm.reset()
})