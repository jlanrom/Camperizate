-- Identidad: lo único que une a una persona con su identificador interno.
-- email es una huella con clave (HMAC), para buscar; correo es el correo cifrado. Ninguno se lee sin CLAVE_DATOS.
CREATE TABLE usuarios (id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, correo TEXT NOT NULL, creado TEXT NOT NULL, visto INTEGER NOT NULL);
CREATE TABLE sesiones (hash TEXT PRIMARY KEY, usuario TEXT NOT NULL, caduca INTEGER NOT NULL);
CREATE TABLE codigos (email TEXT PRIMARY KEY, hash TEXT NOT NULL, caduca INTEGER NOT NULL, enviado INTEGER NOT NULL, intentos INTEGER NOT NULL DEFAULT 0);

-- Todo lo demás. Los registros de salud no llevan usuario, solo un código de persona, y su contenido va cifrado.
CREATE TABLE docs (
  tipo TEXT NOT NULL, id TEXT NOT NULL, padre TEXT, usuario TEXT, datos TEXT NOT NULL, creado INTEGER NOT NULL,
  PRIMARY KEY (tipo, id)
);
CREATE INDEX docs_padre ON docs (tipo, padre);
CREATE INDEX docs_usuario ON docs (tipo, usuario);

-- Intentos por conexión y por correo. La clave es una huella: no se guarda la dirección IP.
CREATE TABLE limites (clave TEXT PRIMARY KEY, n INTEGER NOT NULL, caduca INTEGER NOT NULL);
-- Quién del equipo, o qué creador, abrió datos de participantes o cambió un estudio.
CREATE TABLE bitacora (fecha INTEGER NOT NULL, usuario TEXT, accion TEXT NOT NULL, objeto TEXT);
CREATE INDEX bitacora_fecha ON bitacora (fecha);
