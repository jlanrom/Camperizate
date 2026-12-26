-- Identidad: lo único que une un correo con el identificador interno.
CREATE TABLE usuarios (id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, creado TEXT NOT NULL);
CREATE TABLE sesiones (hash TEXT PRIMARY KEY, usuario TEXT NOT NULL, caduca INTEGER NOT NULL);
CREATE TABLE codigos (email TEXT PRIMARY KEY, hash TEXT NOT NULL, caduca INTEGER NOT NULL, enviado INTEGER NOT NULL, intentos INTEGER NOT NULL DEFAULT 0);

-- Todo lo demás. Los registros de salud no llevan usuario, solo un código de persona.
CREATE TABLE docs (
  tipo TEXT NOT NULL, id TEXT NOT NULL, padre TEXT, usuario TEXT, datos TEXT NOT NULL,
  PRIMARY KEY (tipo, id)
);
CREATE INDEX docs_padre ON docs (tipo, padre);
CREATE INDEX docs_usuario ON docs (tipo, usuario);
