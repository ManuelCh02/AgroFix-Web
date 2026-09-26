export const REGISTER_MACHINE = 1

export function localStorageFn() {
    function setMachineList (instruction, value) {
        if (instruction !== REGISTER_MACHINE) return

        const currentMachines = JSON.parse(localStorage.getItem("machines") ?? "[]")
        const machineList = Array.isArray(currentMachines) ? currentMachines : []

        machineList.push(value)
        localStorage.setItem("machines", JSON.stringify(machineList))
    }

    return {
        setMachineList
    }
}