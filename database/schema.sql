CREATE DATABASE IF NOT EXISTS agrofix
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE agrofix;

-- Máquinas del inventario. Su código (ej.: FUM-01) identifica a cada una.
CREATE TABLE IF NOT EXISTS machines (
    code             VARCHAR(12)   NOT NULL,
    name             VARCHAR(80)   NOT NULL,
    type             ENUM('tractor', 'fumigadora', 'guadanadora', 'motobomba', 'cosechadora', 'remolque', 'otro') NOT NULL,
    model_year       SMALLINT      NULL,
    hour_meter       DECIMAL(10,1) NOT NULL DEFAULT 0,
    service_interval INT UNSIGNED  NOT NULL DEFAULT 500,
    notes            VARCHAR(500)  NULL,
    is_stopped       TINYINT(1)    NOT NULL DEFAULT 0,
    created_at       TIMESTAMP(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (code)
) ENGINE=InnoDB;

-- Jornadas de uso. Cada registro suma sus horas al horómetro de la máquina.
CREATE TABLE IF NOT EXISTS usage_records (
    id           INT UNSIGNED NOT NULL AUTO_INCREMENT,
    machine_code VARCHAR(12)  NOT NULL,
    usage_date   DATE         NOT NULL,
    start_time   TIME         NOT NULL,
    hours        DECIMAL(4,1) NOT NULL,
    comment      VARCHAR(500) NULL,
    created_at   TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    CONSTRAINT fk_usage_records_machine FOREIGN KEY (machine_code)
        REFERENCES machines (code) ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;

-- Fallas reportadas. Las columnas de resolución quedan en NULL mientras
-- la falla siga abierta.
CREATE TABLE IF NOT EXISTS failures (
    id               INT UNSIGNED NOT NULL AUTO_INCREMENT,
    machine_code     VARCHAR(12)  NOT NULL,
    affected_system  ENUM('motor', 'electrico', 'hidraulico', 'transmision', 'bomba-boquillas', 'frenos-direccion', 'llantas-rodaje', 'estructura', 'otro') NOT NULL,
    severity         ENUM('leve', 'moderada', 'critica') NOT NULL,
    stops_machine    TINYINT(1)   NOT NULL DEFAULT 0,
    description      VARCHAR(500) NOT NULL,
    report_date      DATE         NOT NULL,
    status           ENUM('abierta', 'resuelta') NOT NULL DEFAULT 'abierta',
    resolution_date  DATE         NULL,
    solution         VARCHAR(500) NULL,
    spare_parts      VARCHAR(120) NULL,
    repair_cost      INT UNSIGNED NULL,
    left_operational TINYINT(1)   NULL,
    created_at       TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    KEY idx_failures_status (status),
    CONSTRAINT fk_failures_machine FOREIGN KEY (machine_code)
        REFERENCES machines (code) ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;

-- Mantenimientos preventivos o correctivos realizados a cada máquina.
CREATE TABLE IF NOT EXISTS maintenances (
    id               INT UNSIGNED  NOT NULL AUTO_INCREMENT,
    machine_code     VARCHAR(12)   NOT NULL,
    maintenance_type ENUM('preventivo', 'correctivo') NOT NULL,
    maintenance_date DATE          NOT NULL,
    hour_meter       DECIMAL(10,1) NOT NULL,
    work_done        VARCHAR(500)  NOT NULL,
    responsible      VARCHAR(80)   NULL,
    cost             INT UNSIGNED  NOT NULL DEFAULT 0,
    created_at       TIMESTAMP(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    CONSTRAINT fk_maintenances_machine FOREIGN KEY (machine_code)
        REFERENCES machines (code) ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;
