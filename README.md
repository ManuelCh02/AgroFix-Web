# AgroFix-Web

Aplicación web dinámica para controlar el uso, las fallas y el mantenimiento de maquinaria agrícola.
Desarrollada con HTML, CSS y JavaScript en el frontend, PHP en el backend y una base de datos
MySQL/MariaDB administrada con phpMyAdmin.

## Funcionalidades

- Inventario de máquinas: registro, consulta, edición y eliminación.
- Registro de jornadas de uso (actualiza el horómetro) y de mantenimientos preventivos o correctivos.
- Reporte y resolución de fallas, con cambio automático del estado de la máquina (operativa / detenida).
- Cálculo del próximo mantenimiento según el horómetro y el intervalo de servicio.
- Historial por máquina con filtro por tipo de registro y eliminación de usos o mantenimientos registrados por error.
- Listado de fallas con filtros por estado, severidad y texto.
- Reportes: indicadores de la flota, costos por máquina, fallas por sistema, tiempo medio de reparación
  y descarga en CSV.

## Estructura

```
index.php          Punto de entrada: redirige al frontend
frontend/          Páginas HTML, estilos y módulos JavaScript
  assets/css/      Variables, componentes compartidos y estilos por página
  assets/js/       Un módulo por página y utilidades en utils/ (API, formato, estado, notificaciones)
backend/api/       Recursos de la API: machines, usage-records, failures, maintenances, reports
backend/config/    Parámetros de conexión a la base de datos
backend/includes/  Conexión PDO, validación y utilidades HTTP
database/          schema.sql (estructura) y seed.sql (datos de demostración)
scripts/           Publicación del proyecto en htdocs desde WSL
```

## Ejecución local con XAMPP

1. Inicia **Apache** y **MySQL** desde el panel de control de XAMPP.
2. En phpMyAdmin (`http://localhost/phpmyadmin`), abre **Importar** y ejecuta `database/schema.sql`.
   Crea la base de datos `agrofix` con sus cuatro tablas.
3. (Opcional) Importa `database/seed.sql` para cargar datos de demostración. **Borra los datos existentes.**
4. Copia esta carpeta a `C:\xampp\htdocs\agrofix`. Desde WSL también se puede ejecutar `scripts/deploy.sh`.
5. La conexión usa por defecto `127.0.0.1:3306`, usuario `root` sin contraseña (valores de XAMPP).
   Si tu MySQL usa otro puerto o usuario, crea `backend/config/database.local.php` con solo las claves
   que cambian, por ejemplo: `<?php return ['port' => 3500];`
6. Abre `http://localhost/agrofix/`.

La aplicación no tiene inicio de sesión: está pensada solo para ejecutarse en un entorno local.

## API

| Recurso | Métodos |
|---|---|
| `backend/api/machines.php` | `GET` (lista o `?code=`), `POST`, `PUT ?code=`, `DELETE ?code=` |
| `backend/api/usage-records.php` | `GET ?machine=`, `POST`, `DELETE ?id=` (descuenta las horas del horómetro) |
| `backend/api/maintenances.php` | `GET ?machine=`, `POST`, `DELETE ?id=` |
| `backend/api/failures.php` | `GET ?machine=` o `?id=`, `POST`, `PUT ?id=` (resolver) |
| `backend/api/reports.php` | `GET ?desde=&hasta=` (JSON) y `&format=csv` (descarga) |
