-- HU-10: esquema mínimo para registrar pedidos contraentrega.
-- En desarrollo Sequelize crea estas tablas desde las entidades al iniciar.
-- Este script deja el esquema explícito para entornos sin synchronize.

CREATE TABLE IF NOT EXISTS pedido (
    idPedido INT AUTO_INCREMENT PRIMARY KEY,
    codigoSolicitud CHAR(36) NOT NULL,
    nombreComprador VARCHAR(150) NOT NULL,
    telefonoComprador VARCHAR(30) NOT NULL,
    total DECIMAL(12, 2) NOT NULL,
    estado ENUM('pendiente', 'confirmado', 'entregado', 'cancelado')
        NOT NULL DEFAULT 'pendiente',
    fechaPedido DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fechaActualizacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_pedido_codigo_solicitud (codigoSolicitud),
    KEY idx_pedido_fecha (fechaPedido)
);

CREATE TABLE IF NOT EXISTS detalle_pedido (
    idDetalle INT AUTO_INCREMENT PRIMARY KEY,
    idPedido INT NOT NULL,
    idProducto INT NOT NULL,
    nombreProducto VARCHAR(150) NOT NULL,
    precioUnitario DECIMAL(10, 2) NOT NULL,
    cantidad INT NOT NULL,
    subtotal DECIMAL(12, 2) NOT NULL,
    KEY idx_detalle_pedido (idPedido),
    CONSTRAINT fk_detalle_pedido
        FOREIGN KEY (idPedido) REFERENCES pedido (idPedido)
        ON DELETE CASCADE,
    CONSTRAINT fk_detalle_producto
        FOREIGN KEY (idProducto) REFERENCES producto (idProducto)
);

CREATE TABLE IF NOT EXISTS historial_estado_pedido (
    idHistorial INT AUTO_INCREMENT PRIMARY KEY,
    idPedido INT NOT NULL,
    estadoAnterior VARCHAR(20) NULL,
    estadoNuevo VARCHAR(20) NOT NULL,
    idUsuario INT NULL,
    fechaCambio DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    KEY idx_historial_pedido (idPedido),
    CONSTRAINT fk_historial_pedido
        FOREIGN KEY (idPedido) REFERENCES pedido (idPedido)
        ON DELETE CASCADE,
    CONSTRAINT fk_historial_usuario
        FOREIGN KEY (idUsuario) REFERENCES usuarios (id)
        ON DELETE SET NULL
);
