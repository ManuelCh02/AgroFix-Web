<?php
// Recurso /usage-records: jornadas de uso de las máquinas.
//   GET  ?machine=  lista los usos (de una máquina si se indica)
//   POST            registra un uso y suma sus horas al horómetro

require_once __DIR__ . '/../includes/bootstrap.php';

function serializeUsageRecord(array $row): array
{
    return [
        'id' => (int) $row['id'],
        'maquina' => $row['machine_code'],
        'fecha' => $row['usage_date'],
        'inicio' => substr($row['start_time'], 0, 5),
        'horas' => (float) $row['hours'],
        'comentario' => $row['comment'],
        'creado' => (int) $row['created_ms'],
    ];
}

switch ($_SERVER['REQUEST_METHOD']) {
    case 'GET':
        $sql = 'SELECT *, UNIX_TIMESTAMP(created_at) * 1000 AS created_ms FROM usage_records';
        $machine = $_GET['machine'] ?? null;
        $statement = getConnection()->prepare($sql . ($machine ? ' WHERE machine_code = ?' : ''));
        $statement->execute($machine ? [$machine] : []);
        sendJson(array_map('serializeUsageRecord', $statement->fetchAll()));

    case 'POST':
        $input = readJsonBody();
        $machine = requiredText($input, 'maquina', 'Máquina', 12);
        $hours = requiredNumber($input, 'horas', 'Horas', 0.5, 24);
        $values = [
            $machine,
            requiredPastDate($input, 'fecha', 'Fecha'),
            requiredTime($input, 'inicio', 'Hora de inicio'),
            $hours,
            optionalText($input, 'comentario', 'Comentario', 500),
        ];
        assertMachineExists($machine);

        runInTransaction(function (PDO $connection) use ($values, $hours, $machine) {
            $connection
                ->prepare('INSERT INTO usage_records (machine_code, usage_date, start_time, hours, comment)
                    VALUES (?, ?, ?, ?, ?)')
                ->execute($values);
            $connection
                ->prepare('UPDATE machines SET hour_meter = hour_meter + ? WHERE code = ?')
                ->execute([$hours, $machine]);
        });
        sendJson(['registrado' => true], 201);

    default:
        rejectMethod();
}
