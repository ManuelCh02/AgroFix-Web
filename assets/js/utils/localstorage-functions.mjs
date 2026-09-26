export const REGISTER_MACHINE = 1
export const UPDATE_MACHINE = 2

const KEYS = {
    machines: "machines",
    uses: "uses",
    failures: "failures",
    maintenances: "maintenances",
}

function readList(key) {
    try {
        const list = JSON.parse(localStorage.getItem(key) ?? "[]")
        return Array.isArray(list) ? list : []
    } catch {
        return []
    }
}

const writeList = (key, list) => localStorage.setItem(key, JSON.stringify(list))

const createId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7)

const byMachine = (list, codigo) => codigo ? list.filter((item) => item.maquina === codigo) : list

export function localStorageFn() {
    const getMachines = () => readList(KEYS.machines)

    const getMachine = (codigo) => getMachines().find((m) => m.codigo === codigo)

    function setMachineList (instruction, value) {
        const machineList = getMachines()

        if (instruction === REGISTER_MACHINE) {
            machineList.push({
                ...value,
                codigo: value.codigo.trim().toUpperCase(),
                nombre: value.nombre.trim(),
                horometro: Number(value.horometro) || 0,
                intervalo: Number(value.intervalo) || 500,
                detenida: false,
                creado: Date.now(),
            })
        } else if (instruction === UPDATE_MACHINE) {
            const index = machineList.findIndex((m) => m.codigo === value.codigo)
            if (index === -1) return
            machineList[index] = { ...machineList[index], ...value }
        } else {
            return
        }

        localStorage.setItem(KEYS.machines, JSON.stringify(machineList))
    }

    const getUses = (codigo) => byMachine(readList(KEYS.uses), codigo)

    function setUse (value) {
        const machine = getMachine(value.maquina)
        if (!machine) return

        const horas = Number(value.horas)
        writeList(KEYS.uses, [...getUses(), { ...value, id: createId(), horas, creado: Date.now() }])
        setMachineList(UPDATE_MACHINE, { codigo: machine.codigo, horometro: Number(machine.horometro) + horas })
    }

    const getFailures = (codigo) => byMachine(readList(KEYS.failures), codigo)

    const getFailure = (id) => getFailures().find((f) => f.id === id)

    function setFailure (value) {
        const machine = getMachine(value.maquina)
        if (!machine) return

        const failure = {
            ...value,
            id: createId(),
            detenida: value.detenida === "si",
            estado: "abierta",
            creado: Date.now(),
        }

        writeList(KEYS.failures, [...getFailures(), failure])
        if (failure.detenida) setMachineList(UPDATE_MACHINE, { codigo: machine.codigo, detenida: true })
    }

    function resolveFailure (id, value) {
        const failures = getFailures()
        const failure = failures.find((f) => f.id === id)
        if (!failure || failure.estado !== "abierta") return

        const operativa = value.operativa === "si"
        failure.estado = "resuelta"
        failure.resolucion = { ...value, operativa, costo: Number(value.costo) || 0 }
        writeList(KEYS.failures, failures)

        const otraDetenida = failures.some((f) => f.maquina === failure.maquina && f.estado === "abierta" && f.detenida)
        setMachineList(UPDATE_MACHINE, { codigo: failure.maquina, detenida: !operativa || otraDetenida })
    }

    const getMaintenances = (codigo) => byMachine(readList(KEYS.maintenances), codigo)

    function setMaintenance (value) {
        const machine = getMachine(value.maquina)
        if (!machine) return

        const horometro = Number(value.horometro)
        writeList(KEYS.maintenances, [
            ...getMaintenances(),
            { ...value, id: createId(), horometro, costo: Number(value.costo) || 0, creado: Date.now() },
        ])

        if (horometro > Number(machine.horometro)) {
            setMachineList(UPDATE_MACHINE, { codigo: machine.codigo, horometro })
        }
    }

    return {
        getMachines,
        getMachine,
        setMachineList,
        getUses,
        setUse,
        getFailures,
        getFailure,
        setFailure,
        resolveFailure,
        getMaintenances,
        setMaintenance,
    }
}
