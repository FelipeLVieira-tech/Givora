require("dotenv").config();
const express = require("express");
const cors = require("cors");
const { pool } = require("./db");

const PORT = Number(process.env.PORT) || 3001;
const app = express();

app.use(cors());
app.use(express.json());

app.get("/api/ongs", async (_req, res) => {
  try {
    const { rows } = await pool.query(
      "SELECT * FROM ongs ORDER BY criado_em DESC"
    );
    res.json(rows);
  } catch (e) {
    console.error(e);
    res.status(500).json({ erro: "Falha ao listar ONGs" });
  }
});

app.post("/api/ongs", async (req, res) => {
  const { nome, logo_url, cor_primaria, tom, assinatura } = req.body || {};
  if (!nome || typeof nome !== "string") {
    return res.status(400).json({ erro: "Campo nome é obrigatório" });
  }
  try {
    const { rows } = await pool.query(
      `INSERT INTO ongs (nome, logo_url, cor_primaria, tom, assinatura)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [nome, logo_url ?? null, cor_primaria ?? null, tom ?? null, assinatura ?? null]
    );
    res.status(201).json(rows[0]);
  } catch (e) {
    console.error(e);
    res.status(500).json({ erro: "Falha ao criar ONG" });
  }
});

app.get("/api/ongs/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ erro: "id inválido" });
  }
  try {
    const { rows } = await pool.query("SELECT * FROM ongs WHERE id = $1", [id]);
    if (!rows[0]) return res.status(404).json({ erro: "ONG não encontrada" });
    res.json(rows[0]);
  } catch (e) {
    console.error(e);
    res.status(500).json({ erro: "Falha ao buscar ONG" });
  }
});

app.put("/api/ongs/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ erro: "id inválido" });
  }
  const b = req.body || {};
  const sets = [];
  const vals = [];
  let i = 1;
  if (b.nome !== undefined) {
    sets.push(`nome = $${i++}`);
    vals.push(b.nome);
  }
  if (b.logo_url !== undefined) {
    sets.push(`logo_url = $${i++}`);
    vals.push(b.logo_url);
  }
  if (b.cor_primaria !== undefined) {
    sets.push(`cor_primaria = $${i++}`);
    vals.push(b.cor_primaria);
  }
  if (b.tom !== undefined) {
    sets.push(`tom = $${i++}`);
    vals.push(b.tom);
  }
  if (b.assinatura !== undefined) {
    sets.push(`assinatura = $${i++}`);
    vals.push(b.assinatura);
  }
  if (sets.length === 0) {
    return res.status(400).json({ erro: "Nenhum campo para atualizar" });
  }
  vals.push(id);
  try {
    const { rows } = await pool.query(
      `UPDATE ongs SET ${sets.join(", ")} WHERE id = $${i} RETURNING *`,
      vals
    );
    if (!rows[0]) return res.status(404).json({ erro: "ONG não encontrada" });
    res.json(rows[0]);
  } catch (e) {
    console.error(e);
    res.status(500).json({ erro: "Falha ao atualizar ONG" });
  }
});

app.get("/api/ongs/:id/mensagens", async (req, res) => {
  const ongId = Number(req.params.id);
  if (!Number.isInteger(ongId)) {
    return res.status(400).json({ erro: "id inválido" });
  }
  try {
    const { rows } = await pool.query(
      "SELECT * FROM mensagens WHERE ong_id = $1 ORDER BY ordem ASC, id ASC",
      [ongId]
    );
    res.json(rows);
  } catch (e) {
    console.error(e);
    res.status(500).json({ erro: "Falha ao listar mensagens" });
  }
});

app.post("/api/ongs/:id/mensagens", async (req, res) => {
  const ongId = Number(req.params.id);
  if (!Number.isInteger(ongId)) {
    return res.status(400).json({ erro: "id inválido" });
  }
  const { tipo, ordem, conteudo } = req.body || {};
  if (!tipo || typeof tipo !== "string") {
    return res.status(400).json({ erro: "Campo tipo é obrigatório" });
  }
  try {
    const check = await pool.query("SELECT 1 FROM ongs WHERE id = $1", [ongId]);
    if (!check.rows[0]) {
      return res.status(404).json({ erro: "ONG não encontrada" });
    }
    const { rows } = await pool.query(
      `INSERT INTO mensagens (ong_id, tipo, ordem, conteudo)
       VALUES ($1, $2, COALESCE($3, 0), $4)
       RETURNING *`,
      [ongId, tipo, ordem ?? 0, conteudo ?? null]
    );
    res.status(201).json(rows[0]);
  } catch (e) {
    console.error(e);
    res.status(500).json({ erro: "Falha ao criar mensagem" });
  }
});

app.put("/api/mensagens/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ erro: "id inválido" });
  }
  const b = req.body || {};
  const sets = [];
  const vals = [];
  let i = 1;
  if (b.tipo !== undefined) {
    sets.push(`tipo = $${i++}`);
    vals.push(b.tipo);
  }
  if (b.ordem !== undefined) {
    sets.push(`ordem = $${i++}`);
    vals.push(b.ordem);
  }
  if (b.conteudo !== undefined) {
    sets.push(`conteudo = $${i++}`);
    vals.push(b.conteudo);
  }
  if (sets.length === 0) {
    return res.status(400).json({ erro: "Nenhum campo para atualizar" });
  }
  vals.push(id);
  try {
    const { rows } = await pool.query(
      `UPDATE mensagens SET ${sets.join(", ")} WHERE id = $${i} RETURNING *`,
      vals
    );
    if (!rows[0]) return res.status(404).json({ erro: "Mensagem não encontrada" });
    res.json(rows[0]);
  } catch (e) {
    console.error(e);
    res.status(500).json({ erro: "Falha ao atualizar mensagem" });
  }
});

app.post("/api/ongs/:id/banners", async (req, res) => {
  const ongId = Number(req.params.id);
  if (!Number.isInteger(ongId)) {
    return res.status(400).json({ erro: "id inválido" });
  }
  const { url, legenda, ordem } = req.body || {};
  if (!url || typeof url !== "string") {
    return res.status(400).json({ erro: "Campo url é obrigatório" });
  }
  try {
    const check = await pool.query("SELECT 1 FROM ongs WHERE id = $1", [ongId]);
    if (!check.rows[0]) {
      return res.status(404).json({ erro: "ONG não encontrada" });
    }
    const { rows } = await pool.query(
      `INSERT INTO banners (ong_id, url, legenda, ordem)
       VALUES ($1, $2, $3, COALESCE($4, 0))
       RETURNING *`,
      [ongId, url, legenda ?? null, ordem ?? 0]
    );
    res.status(201).json(rows[0]);
  } catch (e) {
    console.error(e);
    res.status(500).json({ erro: "Falha ao criar banner" });
  }
});

app.delete("/api/banners/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ erro: "id inválido" });
  }
  try {
    const { rowCount } = await pool.query("DELETE FROM banners WHERE id = $1", [
      id,
    ]);
    if (!rowCount) return res.status(404).json({ erro: "Banner não encontrado" });
    res.status(204).send();
  } catch (e) {
    console.error(e);
    res.status(500).json({ erro: "Falha ao remover banner" });
  }
});

app.listen(PORT, () => {
  console.log(`Givora API em http://localhost:${PORT}`);
});
