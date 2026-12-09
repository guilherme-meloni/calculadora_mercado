import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import { rateLimit } from 'express-rate-limit'
import { DatabaseSync } from 'node:sqlite'
import path from 'path'
import fs from 'fs'
import { fileURLToPath } from 'url'
import { criarVersus } from './versus.js'
import { paramCodigo, paramCodigoEId, corpoProduto, corpoPreco, queryPaginacao } from './schemas.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const dataDir = path.join(__dirname, 'data')
fs.mkdirSync(dataDir, { recursive: true })

const db = new DatabaseSync(path.join(dataDir, 'mercado.db'))
db.exec('PRAGMA journal_mode = WAL;')

db.exec(`
  CREATE TABLE IF NOT EXISTS produtos (
    codigo_barras TEXT PRIMARY KEY,
    nome TEXT NOT NULL,
    categoria TEXT,
    marca TEXT,
    imagem_url TEXT,
    nutri_score TEXT,
    nova_group TEXT,
    alergenos TEXT,
    origem TEXT,
    fonte TEXT,
    criado_em TEXT NOT NULL
  );
`)
db.exec(`
  CREATE TABLE IF NOT EXISTS precos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    codigo_barras TEXT NOT NULL,
    preco REAL NOT NULL,
    data TEXT NOT NULL,
    FOREIGN KEY (codigo_barras) REFERENCES produtos(codigo_barras)
  );
`)
db.exec(`CREATE INDEX IF NOT EXISTS idx_precos_produto_data ON precos(codigo_barras, data);`)

// ---------- helpers de resposta padronizada ----------
function erro(mensagem, detalhes) {
  return { erro: { mensagem, ...(detalhes ? { detalhes } : {}) } }
}

// valida req.body / req.params / req.query contra um schema Zod;
// em caso de falha, já responde 400 com o formato de erro padrão e para o fluxo.
function validar(schema, parte = 'body') {
  return (req, res, next) => {
    const resultado = schema.safeParse(req[parte])
    if (!resultado.success) {
      return res.status(400).json(erro('Dados inválidos', resultado.error.issues.map(i => ({
        campo: i.path.join('.'),
        problema: i.message
      }))))
    }
    req[parte] = resultado.data
    next()
  }
}

const app = express()
app.use(helmet())
app.use(cors())
app.use(express.json({ limit: '100kb' }))

// limite geral, generoso pra uso normal mas evita um bug em loop derrubar o servidor
app.use(rateLimit({
  windowMs: 60 * 1000,
  limit: 300,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => res.status(429).json(erro('Muitas requisições, espera um pouco e tenta de novo'))
}))

app.get('/', (req, res) => res.json({ status: 'ok', servico: 'mercado-api' }))

const v1 = express.Router()

v1.get('/', (req, res) => res.json({
  versao: 'v1',
  rotas: [
    'GET    /produtos?pagina=&limite=',
    'GET    /produto/:codigo',
    'POST   /produto',
    'GET    /produto/:codigo/historico',
    'GET    /produto/:codigo/media-mensal',
    'POST   /produto/:codigo/preco',
    'DELETE /produto/:codigo/preco/:id',
    'DELETE /produto/:codigo',
  ]
}))

// Lista produtos cadastrados, paginado, com o último preço visto
v1.get('/produtos', validar(queryPaginacao, 'query'), (req, res) => {
  const { pagina, limite } = req.query
  const offset = (pagina - 1) * limite

  const total = db.prepare('SELECT COUNT(*) as n FROM produtos').get().n
  const rows = db.prepare(`
    SELECT p.*,
      (SELECT preco FROM precos WHERE codigo_barras = p.codigo_barras ORDER BY data DESC LIMIT 1) as ultimo_preco,
      (SELECT COUNT(*) FROM precos WHERE codigo_barras = p.codigo_barras) as qtd_registros
    FROM produtos p
    ORDER BY criado_em DESC
    LIMIT ? OFFSET ?
  `).all(limite, offset)

  res.json({
    dados: rows,
    pagina,
    limite,
    total,
    totalPaginas: Math.max(1, Math.ceil(total / limite))
  })
})

// Busca um produto salvo (rápido, sem depender de rede externa)
v1.get('/produto/:codigo', validar(paramCodigo, 'params'), (req, res) => {
  const produto = db.prepare('SELECT * FROM produtos WHERE codigo_barras = ?').get(req.params.codigo)
  if (!produto) return res.status(404).json(erro('Produto não encontrado'))
  res.json(produto)
})

// Cadastra ou atualiza os dados descritivos de um produto
v1.post('/produto', validar(corpoProduto, 'body'), (req, res) => {
  const { codigo_barras, nome, categoria, marca, imagem_url, nutri_score, nova_group, alergenos, origem, fonte } = req.body

  db.prepare(`
    INSERT INTO produtos (codigo_barras, nome, categoria, marca, imagem_url, nutri_score, nova_group, alergenos, origem, fonte, criado_em)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(codigo_barras) DO UPDATE SET
      nome=excluded.nome, categoria=excluded.categoria, marca=excluded.marca,
      imagem_url=excluded.imagem_url, nutri_score=excluded.nutri_score,
      nova_group=excluded.nova_group, alergenos=excluded.alergenos, origem=excluded.origem
  `).run(
    codigo_barras, nome,
    categoria || null, marca || null, imagem_url || null,
    nutri_score || null, nova_group || null,
    alergenos || null, origem || null,
    fonte || 'manual', new Date().toISOString()
  )

  res.json({ ok: true })
})

// Registra um preço (append-only — nunca sobrescreve o anterior)
// 'data' vem do celular no formato AAAA-MM-DD
v1.post('/produto/:codigo/preco', validar(paramCodigo, 'params'), validar(corpoPreco, 'body'), (req, res) => {
  const produto = db.prepare('SELECT codigo_barras FROM produtos WHERE codigo_barras = ?').get(req.params.codigo)
  if (!produto) return res.status(404).json(erro('Cadastre o produto antes de registrar um preço'))

  db.prepare('INSERT INTO precos (codigo_barras, preco, data) VALUES (?, ?, ?)')
    .run(req.params.codigo, req.body.preco, req.body.data)

  res.json({ ok: true })
})

// Histórico bruto de preços de um produto
v1.get('/produto/:codigo/historico', validar(paramCodigo, 'params'), (req, res) => {
  const rows = db.prepare('SELECT id, preco, data FROM precos WHERE codigo_barras = ? ORDER BY data DESC')
    .all(req.params.codigo)
  res.json(rows)
})

// Série mensal pronta pra gráfico: preço médio por mês
v1.get('/produto/:codigo/media-mensal', validar(paramCodigo, 'params'), (req, res) => {
  const rows = db.prepare(`
    SELECT substr(data, 1, 7) as mes, ROUND(AVG(preco), 2) as media, COUNT(*) as amostras
    FROM precos WHERE codigo_barras = ?
    GROUP BY mes ORDER BY mes ASC
  `).all(req.params.codigo)
  res.json(rows)
})

// Apaga um registro de preço específico (ex: um teste que você fez)
v1.delete('/produto/:codigo/preco/:id', validar(paramCodigoEId, 'params'), (req, res) => {
  const info = db.prepare('DELETE FROM precos WHERE id = ? AND codigo_barras = ?')
    .run(req.params.id, req.params.codigo)
  if (info.changes === 0) return res.status(404).json(erro('Registro de preço não encontrado'))
  res.json({ ok: true })
})

// Apaga o produto inteiro e todo o histórico de preço dele
v1.delete('/produto/:codigo', validar(paramCodigo, 'params'), (req, res) => {
  db.prepare('DELETE FROM precos WHERE codigo_barras = ?').run(req.params.codigo)
  const info = db.prepare('DELETE FROM produtos WHERE codigo_barras = ?').run(req.params.codigo)
  if (info.changes === 0) return res.status(404).json(erro('Produto não encontrado'))
  res.json({ ok: true })
})

// Proxy pra Open Library: o navegador não pode mandar um User-Agent customizado,
// e a Open Library pede isso explicitamente (senão pode bloquear/limitar).
v1.get('/livro/:isbn', async (req, res) => {
  const isbn = req.params.isbn
  if (!/^\d{9,13}$/.test(isbn)) return res.status(400).json(erro('ISBN inválido'))

  try {
    const resposta = await fetch(
      `https://openlibrary.org/api/books?bibkeys=ISBN:${isbn}&format=json&jscmd=data`,
      { headers: { 'User-Agent': 'MarketMallow/1.0 (uso pessoal; contato: guilherme)' } }
    )
    const dados = await resposta.json()
    const livro = dados[`ISBN:${isbn}`]
    if (!livro) return res.status(404).json(erro('Livro não encontrado'))
    res.json(livro)
  } catch (e) {
    res.status(502).json(erro('Não consegui consultar a Open Library agora'))
  }
})

app.use('/v1', v1)

// rota que não bateu em nada acima
app.use((req, res) => res.status(404).json(erro('Rota não encontrada')))

// qualquer erro não tratado explicitamente (ex: exceção do SQLite) cai aqui,
// em vez de derrubar o processo ou vazar stack trace pro cliente
app.use((err, req, res, next) => {
  console.error(err)
  res.status(500).json(erro('Erro interno no servidor'))
})

const PORT = process.env.PORT || 3011
const servidor = app.listen(PORT, () => console.log(`mercado-api rodando na porta ${PORT} (rotas em /v1, placar em ws:/v1/versus)`))
criarVersus(servidor)
