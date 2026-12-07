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

// Envía un archivo CSV para descargar. Incluye el BOM de UTF-8 para que Excel
// muestre bien las tildes y usa ";" como separador, como espera Excel en español.
function sendCsv(string $filename, array $header, array $rows): void
{
    header('Content-Type: text/csv; charset=utf-8');
    header('Content-Disposition: attachment; filename="' . $filename . '"');

    $output = fopen('php://output', 'w');
    fwrite($output, "\xEF\xBB\xBF");
    fputcsv($output, $header, ';');
    foreach ($rows as $row) {
        fputcsv($output, $row, ';');
    }
    fclose($output);
    exit;
}
