<?php
// Recurso /failures: reporte, consulta y resolución de fallas.
//   GET  ?machine=  lista las fallas (de una máquina si se indica)
//   GET  ?id=       consulta una falla
//   POST            reporta una falla; puede dejar la máquina detenida
//   PUT  ?id=       marca la falla como resuelta y recalcula el estado de la máquina

require_once __DIR__ . '/../includes/bootstrap.php';

const FAILURE_SYSTEMS = ['motor', 'electrico', 'hidraulico', 'transmision', 'bomba-boquillas', 'frenos-direccion', 'llantas-rodaje', 'estructura', 'otro'];
const FAILURE_SEVERITIES = ['leve', 'moderada', 'critica'];

const SELECT_FAILURE = 'SELECT f.*, m.name AS machine_name, UNIX_TIMESTAMP(f.created_at) * 1000 AS created_ms
    FROM failures f INNER JOIN machines m ON m.code = f.machine_code';

function serializeFailure(array $row): array
{
    return [
        'id' => (int) $row['id'],
        'maquina' => $row['machine_code'],
        'maquinaNombre' => $row['machine_name'],
        'sistema' => $row['affected_system'],
        'severidad' => $row['severity'],
        'detenida' => (bool) $row['stops_machine'],
        'descripcion' => $row['description'],
        'fecha' => $row['report_date'],
        'estado' => $row['status'],
        'creado' => (int) $row['created_ms'],
        'resolucion' => $row['status'] !== 'resuelta' ? null : [
            'fecha' => $row['resolution_date'],
            'solucion' => $row['solution'],
            'repuestos' => $row['spare_parts'],
            'costo' => (int) $row['repair_cost'],
            'operativa' => (bool) $row['left_operational'],
        ],
    ];
}

function findFailure(string $id): array
{
    $statement = getConnection()->prepare(SELECT_FAILURE . ' WHERE f.id = ?');
    $statement->execute([$id]);
    $row = $statement->fetch();

    if (!$row) {
        throw new ApiException('La falla no existe.', 404);
    }
    return serializeFailure($row);
}

switch ($_SERVER['REQUEST_METHOD']) {
    case 'GET':
        if (isset($_GET['id'])) {
            sendJson(findFailure(requiredQueryParam('id')));
        }
        $machine = $_GET['machine'] ?? null;
        $statement = getConnection()->prepare(SELECT_FAILURE . ($machine ? ' WHERE f.machine_code = ?' : ''));
        $statement->execute($machine ? [$machine] : []);
        sendJson(array_map('serializeFailure', $statement->fetchAll()));

    case 'POST':
        $input = readJsonBody();
        $machine = requiredText($input, 'maquina', 'Máquina', 12);
        $stops = isChecked($input, 'detenida');
        $values = [
            $machine,
            requiredOption($input, 'sistema', 'Sistema', FAILURE_SYSTEMS),
            requiredOption($input, 'severidad', 'Severidad', FAILURE_SEVERITIES),
            $stops,
            requiredText($input, 'descripcion', 'Descripción', 500),
            requiredPastDate($input, 'fecha', 'Fecha'),
        ];
        assertMachineExists($machine);

        runInTransaction(function (PDO $connection) use ($values, $stops, $machine) {
            $connection
                ->prepare('INSERT INTO failures (machine_code, affected_system, severity, stops_machine, description, report_date)
                    VALUES (?, ?, ?, ?, ?, ?)')
                ->execute($values);

            if ($stops) {
                $connection->prepare('UPDATE machines SET is_stopped = 1 WHERE code = ?')->execute([$machine]);
            }
        });
        sendJson(['registrada' => true], 201);

    case 'PUT':
        $id = requiredQueryParam('id');
        $failure = findFailure($id);
        $input = readJsonBody();
        $operational = isChecked($input, 'operativa');
        $values = [
            requiredPastDate($input, 'fecha', 'Fecha de solución', $failure['fecha']),
            requiredText($input, 'solucion', 'Solución', 500),
            optionalText($input, 'repuestos', 'Repuestos', 120),
            optionalNumber($input, 'costo', 'Costo', 0, 4000000000, 0),
            $operational,
            $id,
        ];

        runInTransaction(function (PDO $connection) use ($values, $operational, $failure) {
            $statement = $connection->prepare("UPDATE failures SET status = 'resuelta', resolution_date = ?, solution = ?,
                spare_parts = ?, repair_cost = ?, left_operational = ? WHERE id = ? AND status = 'abierta'");
            $statement->execute($values);

            if ($statement->rowCount() === 0) {
                throw new ApiException('Esta falla ya fue resuelta.', 409);
            }

            $connection
                ->prepare("UPDATE machines SET is_stopped = (? = 0 OR EXISTS (
                        SELECT 1 FROM failures WHERE machine_code = ? AND status = 'abierta' AND stops_machine = 1
                    )) WHERE code = ?")
                ->execute([$operational, $failure['maquina'], $failure['maquina']]);
        });
        sendJson(findFailure($id));

    default:
        rejectMethod();
}
