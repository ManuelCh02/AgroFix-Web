-- Datos de demostración de AgroFix.
-- Ejecutar DESPUÉS de schema.sql. ATENCIÓN: borra los datos existentes.
-- Las fechas se calculan a partir del día actual (CURDATE), así el historial,
-- los mantenimientos y los reportes se ven vigentes sin importar cuándo se cargue.

SET NAMES utf8mb4;
USE agrofix;

-- Al borrar las máquinas, ON DELETE CASCADE elimina también usos, fallas y mantenimientos.
DELETE FROM machines;
ALTER TABLE usage_records AUTO_INCREMENT = 1;
ALTER TABLE failures AUTO_INCREMENT = 1;
ALTER TABLE maintenances AUTO_INCREMENT = 1;

-- Los horómetros ya incluyen las horas de los usos registrados más abajo.
INSERT INTO machines (code, name, type, model_year, hour_meter, service_interval, notes, is_stopped, created_at) VALUES
    ('TRC-01', 'Tractor John Deere 5075E',      'tractor',     2019, 2486.5, 250, 'Tractor principal de la finca. Usa aceite 15W-40.',   0, NOW() - INTERVAL 120 DAY),
    ('FUM-01', 'Fumigadora Jacto Arbus 400',    'fumigadora',  2021,  742.0, 150, 'Lavar el tanque y las boquillas después de cada uso.', 1, NOW() - INTERVAL 110 DAY),
    ('GUA-01', 'Guadañadora Stihl FS 280',      'guadanadora', 2022,  395.5, 100, NULL,                                                   0, NOW() - INTERVAL 100 DAY),
    ('MBO-01', 'Motobomba Honda WB30',          'motobomba',   2020, 1188.0, 200, 'Riego del lote 3.',                                    0, NOW() - INTERVAL 90 DAY),
    ('REM-01', 'Remolque agrícola 4 toneladas', 'remolque',    2018,  610.0, 500, 'Revisar presión de llantas cada semana.',              0, NOW() - INTERVAL 80 DAY);

INSERT INTO usage_records (machine_code, usage_date, start_time, hours, comment) VALUES
    ('TRC-01', CURDATE() - INTERVAL 40 DAY, '06:30', 7.5, 'Arado del lote 2'),
    ('TRC-01', CURDATE() - INTERVAL 21 DAY, '07:00', 6.0, 'Transporte de abono'),
    ('TRC-01', CURDATE() - INTERVAL 9 DAY,  '06:00', 8.0, 'Rastrillado del lote 4'),
    ('TRC-01', CURDATE() - INTERVAL 2 DAY,  '06:15', 5.5, NULL),
    ('FUM-01', CURDATE() - INTERVAL 30 DAY, '05:30', 4.0, 'Fumigación preventiva del cafetal'),
    ('FUM-01', CURDATE() - INTERVAL 12 DAY, '05:45', 3.5, 'Aplicación de fungicida'),
    ('FUM-01', CURDATE() - INTERVAL 4 DAY,  '05:30', 2.0, 'Se detuvo por pérdida de presión'),
    ('GUA-01', CURDATE() - INTERVAL 18 DAY, '08:00', 4.5, 'Limpieza de linderos'),
    ('GUA-01', CURDATE() - INTERVAL 6 DAY,  '08:30', 5.0, NULL),
    ('MBO-01', CURDATE() - INTERVAL 25 DAY, '14:00', 6.0, 'Riego lote 3'),
    ('MBO-01', CURDATE() - INTERVAL 11 DAY, '14:00', 6.0, 'Riego lote 3'),
    ('MBO-01', CURDATE() - INTERVAL 3 DAY,  '13:30', 5.0, 'Riego lote 3'),
    ('REM-01', CURDATE() - INTERVAL 15 DAY, '09:00', 3.0, 'Transporte de cosecha');

INSERT INTO maintenances (machine_code, maintenance_type, maintenance_date, hour_meter, work_done, responsible, cost) VALUES
    ('TRC-01', 'preventivo', CURDATE() - INTERVAL 60 DAY, 2250.0, 'Cambio de aceite, filtros de aceite y combustible', 'Taller Agromotores', 480000),
    ('TRC-01', 'correctivo', CURDATE() - INTERVAL 35 DAY, 2300.0, 'Cambio de manguera hidráulica del levante',          'Taller Agromotores', 260000),
    ('FUM-01', 'preventivo', CURDATE() - INTERVAL 45 DAY,  600.0, 'Cambio de membranas y revisión de boquillas',        'Carlos Rodríguez',   210000),
    ('GUA-01', 'preventivo', CURDATE() - INTERVAL 20 DAY,  300.0, 'Cambio de bujía, filtro de aire y afilado',          'Carlos Rodríguez',    85000),
    ('MBO-01', 'preventivo', CURDATE() - INTERVAL 50 DAY, 1000.0, 'Cambio de aceite y limpieza del carburador',         'Carlos Rodríguez',    95000),
    ('REM-01', 'preventivo', CURDATE() - INTERVAL 70 DAY,  450.0, 'Engrase de rodamientos y ajuste de frenos',          'Taller Agromotores', 150000);

INSERT INTO failures (machine_code, affected_system, severity, stops_machine, description, report_date, status,
                      resolution_date, solution, spare_parts, repair_cost, left_operational) VALUES
    ('FUM-01', 'bomba-boquillas', 'critica',  1, 'La bomba pierde presión y el tanque gotea por el acople principal.', CURDATE() - INTERVAL 4 DAY, 'abierta',
        NULL, NULL, NULL, NULL, NULL),
    ('TRC-01', 'electrico',       'moderada', 0, 'Las luces traseras no encienden.',                                     CURDATE() - INTERVAL 7 DAY, 'abierta',
        NULL, NULL, NULL, NULL, NULL),
    ('TRC-01', 'hidraulico',      'critica',  1, 'Fuga de aceite en la manguera del levante hidráulico.',                CURDATE() - INTERVAL 38 DAY, 'resuelta',
        CURDATE() - INTERVAL 35 DAY, 'Se reemplazó la manguera y se completó el nivel de aceite.', 'Manguera hidráulica 1/2"', 180000, 1),
    ('MBO-01', 'motor',           'leve',     0, 'Arranque difícil en las mañanas.',                                     CURDATE() - INTERVAL 28 DAY, 'resuelta',
        CURDATE() - INTERVAL 26 DAY, 'Limpieza del carburador y cambio de bujía.', 'Bujía NGK', 45000, 1),
    ('REM-01', 'llantas-rodaje',  'moderada', 0, 'Llanta trasera derecha con desgaste irregular.',                       CURDATE() - INTERVAL 16 DAY, 'resuelta',
        CURDATE() - INTERVAL 10 DAY, 'Cambio de llanta y alineación del eje.', 'Llanta 7.50-16', 520000, 1);
