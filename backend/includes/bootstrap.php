<?php
// Punto de entrada común de la API: configura la respuesta JSON, centraliza
// el manejo de errores y expone la conexión y las funciones de validación.

require_once __DIR__ . '/http.php';
require_once __DIR__ . '/validation.php';
require_once __DIR__ . '/connection.php';

date_default_timezone_set('America/Bogota');

ini_set('display_errors', '0');

set_exception_handler(function (Throwable $error) {
    if ($error instanceof ApiException) {
        sendJson(['error' => $error->getMessage()], $error->getCode());
    }

    error_log((string) $error);
    sendJson(['error' => 'Ocurrió un error en el servidor. Intenta de nuevo.'], 500);
});
