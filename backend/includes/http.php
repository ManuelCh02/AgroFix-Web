<?php
// Utilidades para leer peticiones y responder en formato JSON.

// Error previsto: su mensaje se muestra al usuario y su código es el estado HTTP.
class ApiException extends Exception
{
}

// Envía la respuesta JSON y termina la ejecución del script.
function sendJson($data, int $status = 200): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

// Convierte el cuerpo JSON de la petición en un arreglo asociativo.
function readJsonBody(): array
{
    $body = json_decode(file_get_contents('php://input'), true);

    if (!is_array($body)) {
        throw new ApiException('El cuerpo de la petición no es un JSON válido.', 400);
    }
    return $body;
}

// Responde 405 cuando el recurso no admite el método HTTP solicitado.
function rejectMethod(): void
{
    throw new ApiException('Método no permitido.', 405);
}
