<?php
// Recurso /usage-records: jornadas de uso de las máquinas.
//   GET  ?machine=  lista los usos (de una máquina si se indica)
//   POST            registra un uso y suma sus horas al horómetro
//   DELETE ?id=     elimina un uso registrado por error y descuenta sus horas del horómetro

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

    case 'DELETE':
        $id = requiredIdParam();

        runInTransaction(function (PDO $connection) use ($id) {
            // FOR UPDATE bloquea el registro para que dos eliminaciones simultáneas
            // no descuenten las horas dos veces.
            $statement = $connection->prepare('SELECT machine_code, hours FROM usage_records WHERE id = ? FOR UPDATE');
            $statement->execute([$id]);
            $record = $statement->fetch();

            if (!$record) {
                throw new ApiException('El registro de uso no existe.', 404);
            }

            $connection->prepare('DELETE FROM usage_records WHERE id = ?')->execute([$id]);
            $connection
                ->prepare('UPDATE machines SET hour_meter = GREATEST(0, hour_meter - ?) WHERE code = ?')
                ->execute([$record['hours'], $record['machine_code']]);
        });
        sendJson(['eliminado' => true]);

    default:
        rejectMethod();
}
