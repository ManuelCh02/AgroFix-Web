<?php
// Recurso /machines: registro, consulta, modificación y eliminación de máquinas.
//   GET            lista todas las máquinas
//   GET    ?code=  consulta una máquina
//   POST           registra una máquina
//   PUT    ?code=  modifica una máquina
//   DELETE ?code=  elimina una máquina junto con su historial (ON DELETE CASCADE)

require_once __DIR__ . '/../includes/bootstrap.php';

const MACHINE_TYPES = ['tractor', 'fumigadora', 'guadanadora', 'motobomba', 'cosechadora', 'remolque', 'otro'];
const SELECT_MACHINE = 'SELECT code, name, type, model_year, hour_meter, service_interval, notes, is_stopped,
    UNIX_TIMESTAMP(created_at) * 1000 AS created_ms FROM machines';

function serializeMachine(array $row): array
{
    return [
        'codigo' => $row['code'],
        'nombre' => $row['name'],
        'tipo' => $row['type'],
        'anio' => $row['model_year'] === null ? null : (int) $row['model_year'],
        'horometro' => (float) $row['hour_meter'],
        'intervalo' => (int) $row['service_interval'],
        'notas' => $row['notes'],
        'detenida' => (bool) $row['is_stopped'],
        'creado' => (int) $row['created_ms'],
    ];
}

function findMachine(string $code): array
{
    $statement = getConnection()->prepare(SELECT_MACHINE . ' WHERE code = ?');
    $statement->execute([$code]);
    $row = $statement->fetch();

    if (!$row) {
        throw new ApiException('La máquina no existe.', 404);
    }
    return serializeMachine($row);
}

function readMachineFields(array $input): array
{
    return [
        requiredText($input, 'nombre', 'Nombre', 80),
        requiredOption($input, 'tipo', 'Tipo', MACHINE_TYPES),
        optionalNumber($input, 'anio', 'Año', 1950, 2100, null),
        requiredNumber($input, 'horometro', 'Horómetro', 0, 999999999),
        optionalNumber($input, 'intervalo', 'Intervalo', 1, 100000, 500),
        optionalText($input, 'notas', 'Notas', 500),
    ];
}

switch ($_SERVER['REQUEST_METHOD']) {
    case 'GET':
        if (isset($_GET['code'])) {
            sendJson(findMachine(requiredQueryParam('code')));
        }
        $rows = getConnection()->query(SELECT_MACHINE . ' ORDER BY created_at')->fetchAll();
        sendJson(array_map('serializeMachine', $rows));

    case 'POST':
        $input = readJsonBody();
        $code = strtoupper(requiredText($input, 'codigo', 'Código', 12));
        $fields = readMachineFields($input);

        try {
            getConnection()
                ->prepare('INSERT INTO machines (code, name, type, model_year, hour_meter, service_interval, notes)
                    VALUES (?, ?, ?, ?, ?, ?, ?)')
                ->execute([$code, ...$fields]);
        } catch (PDOException $error) {
            if ($error->getCode() === '23000') {
                throw new ApiException("Ya existe una máquina con el código $code.", 409);
            }
            throw $error;
        }
        sendJson(findMachine($code), 201);

    case 'PUT':
        $code = requiredQueryParam('code');
        findMachine($code);

        getConnection()
            ->prepare('UPDATE machines SET name = ?, type = ?, model_year = ?, hour_meter = ?,
                service_interval = ?, notes = ? WHERE code = ?')
            ->execute([...readMachineFields(readJsonBody()), $code]);
        sendJson(findMachine($code));

    case 'DELETE':
        $statement = getConnection()->prepare('DELETE FROM machines WHERE code = ?');
        $statement->execute([requiredQueryParam('code')]);

        if ($statement->rowCount() === 0) {
            throw new ApiException('La máquina no existe.', 404);
        }
        sendJson(['eliminada' => true]);

    default:
        rejectMethod();
}
