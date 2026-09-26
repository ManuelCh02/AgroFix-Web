import { localStorageFn, REGISTER_MACHINE } from "./utils/localstorage-functions.mjs";

const machineForm = document.getElementById("machine-register-form")

if (!machineForm) {
    throw new Error("No se encontró el formulario de registro de máquinas.")
}

const { getMachine, setMachineList } = localStorageFn()
const codigoInput = machineForm.elements.codigo

codigoInput.addEventListener("input", () => codigoInput.setCustomValidity(""))

machineForm.addEventListener("submit", (e) => {
    e.preventDefault()

    const data = Object.fromEntries(new FormData(machineForm))
    const codigo = data.codigo.trim().toUpperCase()

    if (getMachine(codigo)) {
        codigoInput.setCustomValidity(`Ya existe una máquina con el código ${codigo}.`)
        codigoInput.reportValidity()
        return
    }

    setMachineList(REGISTER_MACHINE, data)
    window.location.href = `./maquina.html?id=${encodeURIComponent(codigo)}`
})
