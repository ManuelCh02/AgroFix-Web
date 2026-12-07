<?php
// Parámetros de conexión a la base de datos del entorno local.
// Los valores por defecto corresponden a una instalación estándar de XAMPP.
// Para usar otros valores sin modificar este archivo, crea database.local.php
// en esta misma carpeta (está excluido de git) y devuelve solo las claves a cambiar:
//     <?php return ['port' => 3500];
$config = [
    'host'     => '127.0.0.1',
    'port'     => 3306,
    'database' => 'agrofix',
    'user'     => 'root',
    'password' => '',
];

$localFile = __DIR__ . '/database.local.php';

return is_file($localFile) ? array_merge($config, require $localFile) : $config;
