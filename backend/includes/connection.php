<?php
// Conexión a MySQL mediante PDO.

function getConnection(): PDO
{
    static $connection = null;

    if ($connection === null) {
        $config = require __DIR__ . '/../config/database.php';
        $dsn = "mysql:host={$config['host']};port={$config['port']};dbname={$config['database']};charset=utf8mb4";

        try {
            $connection = new PDO($dsn, $config['user'], $config['password'], [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false,
            ]);
        } catch (PDOException $error) {
            error_log((string) $error);
            throw new ApiException('No se pudo conectar con la base de datos.', 503);
        }
    }

    return $connection;
}

function runInTransaction(callable $work)
{
    $connection = getConnection();
    $connection->beginTransaction();

    try {
        $result = $work($connection);
        $connection->commit();
        return $result;
    } catch (Throwable $error) {
        $connection->rollBack();
        throw $error;
    }
}

function assertMachineExists(string $code): void
{
    $statement = getConnection()->prepare('SELECT 1 FROM machines WHERE code = ?');
    $statement->execute([$code]);

    if (!$statement->fetchColumn()) {
        throw new ApiException('La máquina seleccionada no existe.', 404);
    }
}
