// Placar em tempo real (WebSocket) — salas de 2 pessoas, tudo em memória.
// Caminho: /v1/versus  (pelo nginx: /api/v1/versus)
import { WebSocketServer } from 'ws'
import { randomInt } from 'node:crypto'

const ALFABETO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' // sem 0/O/1/I pra não confundir
const TAM_CODIGO = 5
const MAX_MEMBROS = 2
const LIMPEZA_MS = 12 * 60 * 60 * 1000 // sala sem ninguém online por 12h some
const IMG_MAX = 84_000                  // figurinha (data URL, ~60 KB de imagem)
const FEED_MAX = 100                    // itens do feed por sala
const FEED_TTL_MS = 24 * 60 * 60 * 1000 // o feed vive 24h
const FOTO_MAX = 80_000                 // caracteres do data URL (foto já vem reduzida do celular)

const salas = new Map() // codigo -> { codigo, membros: Map(id -> membro), ultimoUso }

function gerarCodigo() {
  for (let tentativa = 0; tentativa < 50; tentativa++) {
    let c = ''
    for (let i = 0; i < TAM_CODIGO; i++) c += ALFABETO[randomInt(ALFABETO.length)]
    if (!salas.has(c)) return c
  }
  throw new Error('sem códigos livres')
}

const codigoValido = (c) => typeof c === 'string' && new RegExp(`^[${ALFABETO}]{${TAM_CODIGO}}$`).test(c)
const idValido = (id) => typeof id === 'string' && /^[a-zA-Z0-9_-]{8,64}$/.test(id)

function limparPerfil(p) {
  const nome = typeof p?.nome === 'string' ? p.nome.trim().slice(0, 20) : ''
  let foto = null
  if (typeof p?.foto === 'string' && p.foto.length <= FOTO_MAX && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(p.foto)) {
    foto = p.foto
  }
  return { nome: nome || 'Jogador', foto }
}

const MAX_ITENS = 300

// aceita só os campos conhecidos, com tamanhos limitados
function limparLista(l) {
  const nomeLista = typeof l?.nome === 'string' ? l.nome.trim().slice(0, 40) : ''
  const itens = []
  for (const i of Array.isArray(l?.itens) ? l.itens.slice(0, MAX_ITENS) : []) {
    const preco = Number(i?.preco), qty = Number(i?.qty)
    if (typeof i?.nome !== 'string' || !Number.isFinite(preco) || !Number.isFinite(qty)) continue
    itens.push({
      nome: i.nome.slice(0, 60),
      preco: Math.min(Math.max(preco, 0), 1_000_000),
      qty: Math.min(Math.max(Math.round(qty), 1), 10_000),
      cat: typeof i.cat === 'string' ? i.cat.slice(0, 8) : '🛒',
      checked: !!i.checked
    })
  }
  return { nome: nomeLista, itens }
}

function podarFeed(sala) {
  const corte = Date.now() - FEED_TTL_MS
  sala.feed = sala.feed.filter(i => i.ts >= corte).slice(-FEED_MAX)
}

const enviar = (ws, obj) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(obj)) }

function publico(m, comFoto) {
  return {
    id: m.id, nome: m.nome, total: m.total, itens: m.itens, online: !!m.ws,
    local: m.local || null, localTs: m.localTs || null,
    ...(comFoto ? { foto: m.foto } : {})
  }
}

function transmitir(sala, tipo) {
  const comFoto = tipo === 'estado'
  const msg = { t: tipo, codigo: sala.codigo, meta: sala.meta ?? null, membros: [...sala.membros.values()].map(m => publico(m, comFoto)) }
  for (const m of sala.membros.values()) enviar(m.ws, msg)
}

export function criarVersus(httpServer, caminho = '/v1/versus') {
  const wss = new WebSocketServer({ server: httpServer, path: caminho, maxPayload: 160 * 1024 })

  // heartbeat: derruba conexões mortas (celular que perdeu sinal)
  const batida = setInterval(() => {
    for (const ws of wss.clients) {
      if (ws.vivo === false) { ws.terminate(); continue }
      ws.vivo = false
      ws.ping()
    }
    const agora = Date.now()
    for (const [codigo, sala] of salas) {
      const alguemOnline = [...sala.membros.values()].some(m => m.ws)
      if (!alguemOnline && agora - sala.ultimoUso > LIMPEZA_MS) salas.delete(codigo)
    }
  }, 30_000)
  wss.on('close', () => clearInterval(batida))

  wss.on('connection', (ws) => {
    ws.vivo = true
    ws.on('pong', () => { ws.vivo = true })
    ws.sessao = null // { sala, id }

    ws.on('message', (bruto) => {
      let msg
      try { msg = JSON.parse(bruto.toString()) } catch { return }
      if (!msg || typeof msg.t !== 'string') return

      if (msg.t === 'ping') return enviar(ws, { t: 'pong' })

      if (msg.t === 'entrar') {
        if (!idValido(msg.id)) return enviar(ws, { t: 'erro', codigo: 'id_invalido', mensagem: 'Identificador inválido' })
        const perfil = limparPerfil(msg.perfil)
        const pedido = typeof msg.codigo === 'string' ? msg.codigo.toUpperCase().trim() : null

        let sala
        if (!pedido) {
          sala = { codigo: gerarCodigo(), membros: new Map(), ultimoUso: Date.now(), feed: [], meta: null }
          salas.set(sala.codigo, sala)
        } else {
          if (!codigoValido(pedido)) return enviar(ws, { t: 'erro', codigo: 'codigo_invalido', mensagem: 'Código inválido' })
          sala = salas.get(pedido)
          if (!sala) {
            if (!msg.retomar) return enviar(ws, { t: 'erro', codigo: 'sala_inexistente', mensagem: 'Sala não encontrada' })
            // servidor reiniciou: quem estava na sala recria com o mesmo código
            sala = { codigo: pedido, membros: new Map(), ultimoUso: Date.now(), feed: [], meta: null }
            salas.set(pedido, sala)
          }
        }

        const existente = sala.membros.get(msg.id)
        if (!existente && sala.membros.size >= MAX_MEMBROS) {
          return enviar(ws, { t: 'erro', codigo: 'sala_cheia', mensagem: 'Essa sala já tem 2 pessoas' })
        }

        // se o mesmo id abrir em outra aba, a conexão antiga cai
        if (existente?.ws && existente.ws !== ws) { existente.ws.sessao = null; existente.ws.close(4000, 'substituida') }

        const membro = existente || { id: msg.id, total: 0, itens: 0 }
        membro.nome = perfil.nome
        membro.foto = perfil.foto
        membro.ws = ws
        if (!existente) { membro.total = 0; membro.itens = 0 }
        sala.membros.set(membro.id, membro)
        sala.ultimoUso = Date.now()
        ws.sessao = { sala, id: membro.id }

        enviar(ws, { t: 'ok', codigo: sala.codigo, euId: membro.id })
        transmitir(sala, 'estado')
        // histórico do feed (últimas 24h)
        podarFeed(sala)
        enviar(ws, { t: 'feedhist', itens: sala.feed })
        // quem entra já recebe o carrinho de quem está na sala
        for (const o of sala.membros.values()) {
          if (o.id !== membro.id && o.lista) enviar(ws, { t: 'lista', id: o.id, ...o.lista })
        }
        return
      }

      const s = ws.sessao
      if (!s) return enviar(ws, { t: 'erro', codigo: 'sem_sala', mensagem: 'Entre numa sala primeiro' })
      const { sala } = s
      const eu = sala.membros.get(s.id)
      if (!eu) return
      sala.ultimoUso = Date.now()

      if (msg.t === 'total') {
        const total = Number(msg.total)
        const itens = Number(msg.itens)
        if (!Number.isFinite(total) || total < 0 || total > 10_000_000) return
        eu.total = Math.round(total * 100) / 100
        eu.itens = Number.isInteger(itens) && itens >= 0 && itens < 10_000 ? itens : 0
        return transmitir(sala, 'placar')
      }

      if (msg.t === 'lista') {
        eu.lista = limparLista(msg)
        for (const o of sala.membros.values()) {
          if (o.id !== eu.id) enviar(o.ws, { t: 'lista', id: eu.id, ...eu.lista })
        }
        return
      }

      if (msg.t === 'meta') {
        const v = msg.valor === null ? null : Number(msg.valor)
        if (v !== null && (!Number.isFinite(v) || v <= 0 || v > 10_000_000)) return
        sala.meta = v === null ? null : Math.round(v * 100) / 100
        return transmitir(sala, 'placar')
      }

      if (msg.t === 'feed') {
        const agora = Date.now()
        if (agora - (eu.ultimoFeed || 0) < 350) return // anti-flood
        eu.ultimoFeed = agora

        const tipo = msg.tipo
        const item = { id: `${agora.toString(36)}${randomInt(1e6).toString(36)}`, de: eu.id, nome: eu.nome, tipo, ts: agora }

        if (tipo === 'texto') {
          const texto = typeof msg.texto === 'string' ? msg.texto.trim().slice(0, 300) : ''
          if (!texto) return
          item.texto = texto
        } else if (tipo === 'corredor') {
          const texto = typeof msg.texto === 'string' ? msg.texto.trim().slice(0, 40) : ''
          if (!texto) return
          item.texto = texto
          eu.local = texto
          eu.localTs = agora
        } else if (tipo === 'procura') {
          // sem conteúdo: só o alerta
        } else if (tipo === 'figurinha') {
          if (typeof msg.img !== 'string' || msg.img.length > IMG_MAX || !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(msg.img)) return
          item.img = msg.img
        } else return

        sala.feed.push(item)
        podarFeed(sala)
        for (const m of sala.membros.values()) enviar(m.ws, { t: 'feed', item })
        if (tipo === 'corredor') transmitir(sala, 'placar')
        return
      }

      if (msg.t === 'perfil') {
        const p = limparPerfil(msg.perfil)
        eu.nome = p.nome
        eu.foto = p.foto
        return transmitir(sala, 'estado')
      }

      if (msg.t === 'sair') {
        sala.membros.delete(s.id)
        ws.sessao = null
        if (sala.membros.size === 0) salas.delete(sala.codigo)
        else transmitir(sala, 'estado')
        return enviar(ws, { t: 'saiu' })
      }
    })

    ws.on('close', () => {
      const s = ws.sessao
      if (!s) return
      const m = s.sala.membros.get(s.id)
      if (m && m.ws === ws) {
        m.ws = null
        s.sala.ultimoUso = Date.now()
        transmitir(s.sala, 'placar')
      }
    })

    ws.on('error', () => {})
  })

  return wss
}
