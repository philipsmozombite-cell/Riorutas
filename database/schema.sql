CREATE DATABASE IF NOT EXISTS riorutas CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE riorutas;
CREATE TABLE IF NOT EXISTS ruta (id INT AUTO_INCREMENT PRIMARY KEY, origen VARCHAR(60) NOT NULL, destino VARCHAR(60) NOT NULL, distancia_km DECIMAL(8,2) NOT NULL CHECK(distancia_km BETWEEN 1 AND 3000), CHECK(origen <> destino));
CREATE TABLE IF NOT EXISTS embarcacion (id INT AUTO_INCREMENT PRIMARY KEY, nombre VARCHAR(100) NOT NULL, tipo ENUM('lancha','rapido','ferry') NOT NULL);
CREATE TABLE IF NOT EXISTS viaje (id INT AUTO_INCREMENT PRIMARY KEY, ruta_id INT NOT NULL, embarcacion_id INT NOT NULL, sentido ENUM('surcada','bajada') NOT NULL, temporada ENUM('creciente','vaciante') NOT NULL, salida DATETIME NOT NULL, llegada DATETIME NULL, FOREIGN KEY(ruta_id) REFERENCES ruta(id), FOREIGN KEY(embarcacion_id) REFERENCES embarcacion(id), CHECK(llegada IS NULL OR llegada > salida));
