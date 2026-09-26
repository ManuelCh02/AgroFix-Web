export function getMaintInfo(machine, maintenances = []) {
    const horometro = Number(machine.horometro) || 0
    const intervalo = Number(machine.intervalo) || 500
    const preventivos = maintenances.filter((m) => m.tipo === "preventivo").map((m) => Number(m.horometro))

    const base = preventivos.length ? Math.max(...preventivos) : Math.floor(horometro / intervalo) * intervalo
    const proximo = base + intervalo
    const restantes = proximo - horometro
    const progreso = Math.min(100, Math.max(0, Math.round(((horometro - base) / intervalo) * 100)))

    return { horometro, intervalo, proximo, restantes, progreso, vencido: restantes <= 0, cercano: restantes <= intervalo * 0.1 }
}

export function getStatus(machine, openFailures, maint) {
    if (machine.detenida) return { label: "Detenida", tone: "danger" }
    if (openFailures.length) return { label: "Con falla", tone: "warn" }
    if (maint.vencido) return { label: "Mant. vencido", tone: "warn" }
    return { label: "Operativa", tone: "ok" }
}

export function getMachineSummary(machine, storage) {
    const openFailures = storage.getFailures(machine.codigo).filter((f) => f.estado === "abierta")
    const maint = getMaintInfo(machine, storage.getMaintenances(machine.codigo))
    return { machine, openFailures, maint, status: getStatus(machine, openFailures, maint) }
}
