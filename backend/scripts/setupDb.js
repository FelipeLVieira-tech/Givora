/**
 * Cria tabelas e insere dados de exemplo (Wise Madness).
 * Execute: npm run db:setup
 */
require("dotenv").config({ path: require("path").join(__dirname, "..", ".env") });
const { pool } = require("../src/db");

const ddl = `
CREATE TABLE IF NOT EXISTS ongs (
  id SERIAL PRIMARY KEY,
  nome VARCHAR(255) NOT NULL,
  logo_url TEXT,
  cor_primaria VARCHAR(32),
  tom VARCHAR(255),
  assinatura TEXT,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS mensagens (
  id SERIAL PRIMARY KEY,
  ong_id INTEGER NOT NULL REFERENCES ongs(id) ON DELETE CASCADE,
  tipo VARCHAR(64) NOT NULL,
  ordem INTEGER NOT NULL DEFAULT 0,
  conteudo TEXT,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS banners (
  id SERIAL PRIMARY KEY,
  ong_id INTEGER NOT NULL REFERENCES ongs(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  legenda TEXT,
  ordem INTEGER NOT NULL DEFAULT 0,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
`;

async function main() {
  const client = await pool.connect();
  try {
    await client.query(ddl);

    const existing = await client.query(
      "SELECT id FROM ongs WHERE nome = $1 LIMIT 1",
      ["Wise Madness"]
    );

    let ongId;
    if (existing.rows.length > 0) {
      ongId = existing.rows[0].id;
      console.log("ONG Wise Madness já existe, id:", ongId);
    } else {
      const ins = await client.query(
        `INSERT INTO ongs (nome, cor_primaria, tom, assinatura)
         VALUES ($1, $2, $3, $4)
         RETURNING id`,
        [
          "Wise Madness",
          "#2E7D32",
          "acolhedor",
          "— Equipe Wise Madness",
        ]
      );
      ongId = ins.rows[0].id;
      console.log("ONG Wise Madness criada, id:", ongId);
    }

    const msgCount = await client.query(
      "SELECT COUNT(*)::int AS c FROM mensagens WHERE ong_id = $1",
      [ongId]
    );
    if (msgCount.rows[0].c === 0) {
      await client.query(
        `INSERT INTO mensagens (ong_id, tipo, ordem, conteudo) VALUES
         ($1, 'boas_vindas', 1, $2),
         ($1, 'agradecimento', 2, $3)`,
        [
          ongId,
          "Olá! Obrigado por apoiar a Wise Madness. Sua doação transforma vidas.",
          "Muito obrigado pela sua contribuição. Juntos fazemos a diferença!",
        ]
      );
      console.log("Duas mensagens de exemplo inseridas.");
    } else {
      console.log("Mensagens de exemplo já existem para esta ONG.");
    }

    console.log("Setup concluído.");
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
