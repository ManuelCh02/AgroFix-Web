<?php
// Recurso /reports: indicadores consolidados calculados con consultas de agregación.
//   GET ?desde=&hasta=              resumen en JSON del periodo (por defecto, el año en curso)
//   GET ?desde=&hasta=&format=csv   descarga los costos y horas por máquina en CSV

require_once __DIR__ . '/../includes/bootstrap.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    rejectMethod();
}

$from = optionalDateParam('desde', date('Y-01-01'));
$to = optionalDateParam('hasta', date('Y-m-d'));

if ($from > $to) {
    throw new ApiException('La fecha inicial no puede ser posterior a la final.', 400);
}

$connection = getConnection();

// Ejecuta una consulta preparada con el rango de fechas y devuelve todas las filas.
function fetchAllWith(PDO $connection, string $sql, array $params): array
{
    $statement = $connection->prepare($sql);
    $statement->execute($params);
    return $statement->fetchAll();
}

// Horas y costos de cada máquina en el periodo. Cada subconsulta agrega una tabla
// distinta para no multiplicar filas, como ocurriría al unir las tres con JOIN.
$machines = fetchAllWith($connection, "SELECT m.code, m.name, m.type,
        COALESCE((SELECT SUM(u.hours) FROM usage_records u
            WHERE u.machine_code = m.code AND u.usage_date BETWEEN :f1 AND :t1), 0) AS hours,
        COALESCE((SELECT SUM(x.cost) FROM maintenances x
            WHERE x.machine_code = m.code AND x.maintenance_type = 'preventivo' AND x.maintenance_date BETWEEN :f2 AND :t2), 0) AS preventive,
        COALESCE((SELECT SUM(x.cost) FROM maintenances x
            WHERE x.machine_code = m.code AND x.maintenance_type = 'correctivo' AND x.maintenance_date BETWEEN :f3 AND :t3), 0) AS corrective,
        COALESCE((SELECT SUM(f.repair_cost) FROM failures f
            WHERE f.machine_code = m.code AND f.status = 'resuelta' AND f.resolution_date BETWEEN :f4 AND :t4), 0) AS repairs,
        (SELECT COUNT(*) FROM failures f
            WHERE f.machine_code = m.code AND f.report_date BETWEEN :f5 AND :t5) AS failures
    FROM machines m
    ORDER BY m.code", [
    'f1' => $from, 't1' => $to, 'f2' => $from, 't2' => $to, 'f3' => $from,
    't3' => $to, 'f4' => $from, 't4' => $to, 'f5' => $from, 't5' => $to,
]);

$machines = array_map(function (array $row) {
    $preventive = (int) $row['preventive'];
    $corrective = (int) $row['corrective'];
    $repairs = (int) $row['repairs'];

    return [
        'codigo' => $row['code'],
        'nombre' => $row['name'],
        'tipo' => $row['type'],
        'horas' => (float) $row['hours'],
        'fallas' => (int) $row['failures'],
        'preventivo' => $preventive,
        'correctivo' => $corrective,
        'reparaciones' => $repairs,
        'total' => $preventive + $corrective + $repairs,
    ];
}, $machines);

if (($_GET['format'] ?? '') === 'csv') {
    sendCsv(
        "agrofix-reporte-$from-a-$to.csv",
        ['Código', 'Máquina', 'Tipo', 'Horas de uso', 'Fallas reportadas', 'Mant. preventivo', 'Mant. correctivo', 'Reparaciones', 'Costo total'],
        array_map(fn (array $m) => [
            $m['codigo'], $m['nombre'], $m['tipo'], str_replace('.', ',', (string) $m['horas']),
            $m['fallas'], $m['preventivo'], $m['correctivo'], $m['reparaciones'], $m['total'],
        ], $machines)
    );
}

// Estado actual del inventario: no depende del periodo consultado.
$fleet = $connection->query("SELECT COUNT(*) AS total, COALESCE(SUM(is_stopped), 0) AS stopped,
        (SELECT COUNT(*) FROM failures WHERE status = 'abierta') AS open_failures,
        (SELECT COUNT(*) FROM failures WHERE status = 'abierta' AND severity = 'critica') AS critical_failures
    FROM machines")->fetch();

$failuresBySystem = fetchAllWith($connection, 'SELECT affected_system, COUNT(*) AS total FROM failures
    WHERE report_date BETWEEN ? AND ? GROUP BY affected_system ORDER BY total DESC, affected_system', [$from, $to]);

// Tiempo medio de reparación (MTTR): días entre el reporte y la solución de cada falla.
$repairDays = fetchAllWith($connection, "SELECT AVG(DATEDIFF(resolution_date, report_date)) AS days, COUNT(*) AS resolved
    FROM failures WHERE status = 'resuelta' AND resolution_date BETWEEN ? AND ?", [$from, $to])[0];

sendJson([
    'periodo' => ['desde' => $from, 'hasta' => $to],
    'flota' => [
        'maquinas' => (int) $fleet['total'],
        'detenidas' => (int) $fleet['stopped'],
        'fallasAbiertas' => (int) $fleet['open_failures'],
        'fallasCriticas' => (int) $fleet['critical_failures'],
    ],
    'totales' => [
        'horas' => array_sum(array_column($machines, 'horas')),
        'preventivo' => array_sum(array_column($machines, 'preventivo')),
        'correctivo' => array_sum(array_column($machines, 'correctivo')),
        'reparaciones' => array_sum(array_column($machines, 'reparaciones')),
        'costo' => array_sum(array_column($machines, 'total')),
        'fallasResueltas' => (int) $repairDays['resolved'],
        'diasReparacion' => $repairDays['days'] === null ? null : round((float) $repairDays['days'], 1),
    ],
    'maquinas' => $machines,
    'fallasPorSistema' => array_map(fn (array $row) => [
        'sistema' => $row['affected_system'],
        'total' => (int) $row['total'],
    ], $failuresBySystem),
]);
