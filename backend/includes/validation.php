<?php
// Validación en el servidor: los controles del formulario se pueden omitir,
// por lo que cada dato se comprueba de nuevo antes de llegar a la base de datos.

function invalidField(string $message): void
{
    throw new ApiException($message, 422);
}

function optionalText(array $input, string $field, string $label, int $maxLength): ?string
{
    $value = trim((string) ($input[$field] ?? ''));

    if (mb_strlen($value) > $maxLength) {
        invalidField("$label: admite máximo $maxLength caracteres.");
    }
    return $value === '' ? null : $value;
}

function requiredText(array $input, string $field, string $label, int $maxLength): string
{
    $value = optionalText($input, $field, $label, $maxLength);

    if ($value === null) {
        invalidField("$label: este campo es obligatorio.");
    }
    return $value;
}

function requiredOption(array $input, string $field, string $label, array $options): string
{
    $value = $input[$field] ?? null;

    if (!in_array($value, $options, true)) {
        invalidField("$label: el valor no es válido.");
    }
    return $value;
}

function requiredNumber(array $input, string $field, string $label, float $min, float $max): float
{
    $value = $input[$field] ?? null;

    if (!is_numeric($value) || $value < $min || $value > $max) {
        invalidField("$label: el valor debe estar entre $min y $max.");
    }
    return (float) $value;
}

function optionalNumber(array $input, string $field, string $label, float $min, float $max, ?float $default): ?float
{
    if (($input[$field] ?? '') === '') {
        return $default;
    }
    return requiredNumber($input, $field, $label, $min, $max);
}

function requiredPastDate(array $input, string $field, string $label, ?string $min = null): string
{
    $value = (string) ($input[$field] ?? '');
    $date = DateTime::createFromFormat('!Y-m-d', $value);

    if (!$date || $date->format('Y-m-d') !== $value) {
        invalidField("$label: el valor no es una fecha válida.");
    }
    if ($value > date('Y-m-d')) {
        invalidField("$label: no puede ser futura.");
    }
    if ($min !== null && $value < $min) {
        invalidField("$label: no puede ser anterior a $min.");
    }
    return $value;
}

function requiredTime(array $input, string $field, string $label): string
{
    $value = (string) ($input[$field] ?? '');

    if (!preg_match('/^([01]\d|2[0-3]):[0-5]\d$/', $value)) {
        invalidField("$label: el valor no es una hora válida.");
    }
    return $value;
}

function isChecked(array $input, string $field): int
{
    return ($input[$field] ?? '') === 'si' ? 1 : 0;
}

// Parámetro obligatorio de la URL, por ejemplo el id del registro a modificar.
function requiredQueryParam(string $name): string
{
    $value = trim((string) ($_GET[$name] ?? ''));

    if ($value === '') {
        throw new ApiException("Falta el parámetro $name.", 400);
    }
    return $value;
}

// Fecha opcional de la URL en formato AAAA-MM-DD, usada en los filtros de los reportes.
function optionalDateParam(string $name, string $default): string
{
    $value = trim((string) ($_GET[$name] ?? ''));

    if ($value === '') {
        return $default;
    }

    $date = DateTime::createFromFormat('!Y-m-d', $value);
    if (!$date || $date->format('Y-m-d') !== $value) {
        throw new ApiException("El parámetro $name no es una fecha válida.", 400);
    }
    return $value;
}

// Identificador numérico obligatorio de la URL (?id=).
function requiredIdParam(): int
{
    $value = requiredQueryParam('id');

    if (!ctype_digit($value) || (int) $value < 1) {
        throw new ApiException('El parámetro id no es válido.', 400);
    }
    return (int) $value;
}
