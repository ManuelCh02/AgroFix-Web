<?php
// Recurso /maintenances: mantenimientos preventivos y correctivos.
//   GET  ?machine=  lista los mantenimientos (de una máquina si se indica)
//   POST            registra un mantenimiento y actualiza el horómetro si es mayor
//   DELETE ?id=     elimina un mantenimiento registrado por error
//                   (el horómetro no cambia: pudo actualizarse después con otros registros)

require_once __DIR__ . '/../includes/bootstrap.php';

const MAINTENANCE_TYPES = ['preventivo', 'correctivo'];

function serializeMaintenance(array $row): array
{
    return [
        'id' => (int) $row['id'],
        'maquina' => $row['machine_code'],
        'tipo' => $row['maintenance_type'],
        'fecha' => $row['maintenance_date'],
        'horometro' => (float) $row['hour_meter'],
        'trabajos' => $row['work_done'],
        'responsable' => $row['responsible'],
        'costo' => (int) $row['cost'],
        'creado' => (int) $row['created_ms'],
    ];
}

switch ($_SERVER['REQUEST_METHOD']) {
    case 'GET':
        $sql = 'SELECT *, UNIX_TIMESTAMP(created_at) * 1000 AS created_ms FROM maintenances';
        $machine = $_GET['machine'] ?? null;
        $statement = getConnection()->prepare($sql . ($machine ? ' WHERE machine_code = ?' : ''));
        $statement->execute($machine ? [$machine] : []);
        sendJson(array_map('serializeMaintenance', $statement->fetchAll()));

    case 'POST':
        $input = readJsonBody();
        $machine = requiredText($input, 'maquina', 'Máquina', 12);
        $hourMeter = requiredNumber($input, 'horometro', 'Horómetro', 0, 999999999);
        $values = [
            $machine,
            requiredOption($input, 'tipo', 'Tipo', MAINTENANCE_TYPES),
            requiredPastDate($input, 'fecha', 'Fecha'),
            $hourMeter,
            requiredText($input, 'trabajos', 'Trabajos realizados', 500),
            optionalText($input, 'responsable', 'Responsable', 80),
            optionalNumber($input, 'costo', 'Costo', 0, 4000000000, 0),
        ];
        assertMachineExists($machine);

        runInTransaction(function (PDO $connection) use ($values, $hourMeter, $machine) {
            $connection
                ->prepare('INSERT INTO maintenances (machine_code, maintenance_type, maintenance_date, hour_meter, work_done, responsible, cost)
                    VALUES (?, ?, ?, ?, ?, ?, ?)')
                ->execute($values);
            $connection
                ->prepare('UPDATE machines SET hour_meter = GREATEST(hour_meter, ?) WHERE code = ?')
                ->execute([$hourMeter, $machine]);
        });
        sendJson(['registrado' => true], 201);

    case 'DELETE':
        $statement = getConnection()->prepare('DELETE FROM maintenances WHERE id = ?');
        $statement->execute([requiredIdParam()]);

        if ($statement->rowCount() === 0) {
            throw new ApiException('El mantenimiento no existe.', 404);
        }
        sendJson(['eliminado' => true]);

    default:
        rejectMethod();
}
