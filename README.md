# AgroFix-Web

Aplicación web dinámica para controlar el uso, las fallas y el mantenimiento de maquinaria agrícola.
Desarrollada con HTML, CSS y JavaScript en el frontend, PHP en el backend y una base de datos
MySQL/MariaDB administrada con phpMyAdmin.

## Estructura

```
index.php        Punto de entrada: redirige al frontend
frontend/        Páginas HTML, estilos y módulos JavaScript
backend/api/     Recursos de la API: machines, usage-records, failures, maintenances
backend/config/  Parámetros de conexión a la base de datos
backend/includes/ Conexión PDO, validación y utilidades HTTP
database/        Script SQL de creación de la base de datos
scripts/         Publicación del proyecto en htdocs desde WSL
```

## Ejecución local con XAMPP

1. Inicia **Apache** y **MySQL** desde el panel de control de XAMPP.
2. En phpMyAdmin (`http://localhost/phpmyadmin`), abre **Importar** y ejecuta `database/schema.sql`.
   Crea la base de datos `agrofix` con sus cuatro tablas.
3. Copia esta carpeta a `C:\xampp\htdocs\agrofix`. Desde WSL también se puede ejecutar `scripts/deploy.sh`.
4. Revisa `backend/config/database.php`. El puerto está en `3500`; con la instalación por defecto de XAMPP
   debe cambiarse a `3306`.
5. Abre `http://localhost/agrofix/`.

La aplicación no tiene inicio de sesión: está pensada solo para ejecutarse en un entorno local.
