// Competição em tempo real (WebSocket) — cliente.
// Guarda perfil (id, nome, foto) e a sala no aparelho; reconecta sozinho.
import { writable, get, derived } from 'svelte/store'
import { avisar } from './avisos.js'
import { totalAtual, activeList } from './store.js'

const CHAVE_PERFIL = 'mercado_versus_perfil'
const CHAVE_SALA = 'mercado_versus_sala'

function novoId() {
  const b = crypto.getRandomValues(new Uint8Array(12))
  return Array.from(b, x => x.toString(16).padStart(2, '0')).join('')
}

function lerJSON(chave, padrao) {
  try { return JSON.parse(localStorage.getItem(chave)) ?? padrao } catch { return padrao }
}
function gravar(chave, valor) {
  try { localStorage.setItem(chave, JSON.stringify(valor)) } catch { /* sem espaço/privado */ }
}

// ---------- perfil ----------
const perfilInicial = (() => {
  const p = lerJSON(CHAVE_PERFIL, null)
  return { id: p?.id || novoId(), nome: p?.nome || '', foto: p?.foto || null }
})()
export const perfil = writable(perfilInicial)
perfil.subscribe(p => gravar(CHAVE_PERFIL, p))

// ---------- estado da conexão ----------
// status: 'fora' | 'conectando' | 'online'
// convite vindo de ?sala=CODIGO (link do QR)
export const convite = writable(null)

// carrinhos dos outros na sala: { [id]: { nome, itens: [...] } }
export const listas = writable({})

// feed da sala (24h, só em memória no servidor)
export const feed = writable([])
// painel da sala: { aberto, ferramenta: null | 'meta' | 'corredor' }
export const salaPainel = writable({ aberto: false, ferramenta: null })
export const salaAberta = derived(salaPainel, p => p.aberto)
export function abrirSala(ferramenta = null) { salaPainel.set({ aberto: true, ferramenta }) }
export const naoLidas = writable(0)
export const previa = writable(null)      // { texto, ts } — toast quando o chat está fechado

export const versus = writable({
  status: 'fora',
  codigo: null,
  euId: perfilInicial.id,
  membros: [],
  meta: null,
  erro: null,
  aviso: null // { texto, ts } — "Fulana entrou"
})

let ws = null
let tentativas = 0
let timerReconectar = null
let timerPing = null
let queroSala = lerJSON(CHAVE_SALA, null) // { codigo }
let pendente = null                       // mensagem 'entrar' a enviar quando abrir
let ultimoEnvio = ''
let ultimaLista = ''

function urlWs() {
  const base = import.meta.env.VITE_MERCADO_API_URL || '/api/v1'
  const abs = new URL(base, location.href)
  abs.protocol = abs.protocol === 'https:' ? 'wss:' : 'ws:'
  abs.pathname = abs.pathname.replace(/\/$/, '') + '/versus'
  return abs.toString()
}

function perfilParaEnvio() {
  const p = get(perfil)
  return { nome: p.nome, foto: p.foto }
}

function enviar(obj) {
  if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(obj))
}

function limparTimers() {
  clearTimeout(timerReconectar)
  clearInterval(timerPing)
}

function conectar() {
  limparTimers()
  if (ws) { try { ws.onclose = null; ws.close() } catch { /* ignora */ } }
  versus.update(v => ({ ...v, status: 'conectando', erro: null }))

  try {
    ws = new WebSocket(urlWs())
  } catch {
    agendarReconexao()
    return
  }

  ws.onopen = () => {
    tentativas = 0
    if (pendente) { enviar(pendente); pendente = null }
    timerPing = setInterval(() => enviar({ t: 'ping' }), 25_000)
  }

  ws.onmessage = (ev) => {
    let m
    try { m = JSON.parse(ev.data) } catch { return }

    if (m.t === 'ok') {
      queroSala = { codigo: m.codigo }
      gravar(CHAVE_SALA, queroSala)
      versus.update(v => ({ ...v, status: 'online', codigo: m.codigo, euId: m.euId, erro: null }))
      ultimoEnvio = '' // força reenvio do total
      ultimaLista = ''
      enviarTotal(get(totalAtual))
      enviarLista(get(activeList))
    }
    else if (m.t === 'estado') {
      versus.update(v => {
        const antes = new Set(v.membros.map(x => x.id))
        const novo = m.membros.find(x => !antes.has(x.id) && x.id !== v.euId)
        return {
          ...v,
          codigo: m.codigo,
          membros: m.membros,
          meta: m.meta ?? null,
          aviso: novo && v.membros.length ? { texto: `${novo.nome} entrou na sala`, ts: Date.now() } : v.aviso
        }
      })
    }
    else if (m.t === 'placar') {
      // versão leve: só total/itens/online — mantém foto que já temos
      versus.update(v => ({
        ...v,
        meta: m.meta ?? null,
        membros: m.membros.map(n => ({ ...(v.membros.find(x => x.id === n.id) || {}), ...n }))
      }))
    }
    else if (m.t === 'feedhist') {
      feed.set(m.itens || [])
    }
    else if (m.t === 'feed') {
      feed.update(l => (l.some(x => x.id === m.item.id) ? l : [...l, m.item].slice(-100)))
      if (m.item.de !== get(versus).euId) chegouDoOutro(m.item)
    }
    else if (m.t === 'lista') {
      listas.update(l => ({ ...l, [m.id]: { nome: m.nome, itens: m.itens } }))
    }
    else if (m.t === 'erro') {
      if (m.codigo === 'sala_inexistente' || m.codigo === 'sala_cheia' || m.codigo === 'codigo_invalido') {
        queroSala = null
        gravar(CHAVE_SALA, null)
        pendente = null
        encerrar()
      }
      versus.update(v => ({ ...v, erro: m.mensagem, status: queroSala ? v.status : 'fora', codigo: queroSala ? v.codigo : null, membros: queroSala ? v.membros : [] }))
    }
    else if (m.t === 'saiu') {
      encerrar()
      versus.update(v => ({ ...v, status: 'fora', codigo: null, membros: [], erro: null }))
    }
  }

  ws.onclose = (ev) => {
    clearInterval(timerPing)
    if (ev.code === 4000) { // mesma conta abriu em outra aba: não briga por ela
      versus.update(v => ({ ...v, status: 'fora', erro: 'Você abriu a sala em outra aba ou aparelho' }))
      return
    }
    if (queroSala) agendarReconexao()
    else versus.update(v => ({ ...v, status: 'fora' }))
  }
  ws.onerror = () => { /* onclose cuida */ }
}

function agendarReconexao() {
  versus.update(v => ({ ...v, status: 'conectando' }))
  const espera = Math.min(15_000, 800 * 2 ** tentativas++)
  clearTimeout(timerReconectar)
  timerReconectar = setTimeout(() => {
    if (queroSala) {
      pendente = { t: 'entrar', id: get(perfil).id, codigo: queroSala.codigo, retomar: true, perfil: perfilParaEnvio() }
      conectar()
    }
  }, espera)
}

function encerrar() {
  limparTimers()
  if (ws) { try { ws.onclose = null; ws.close() } catch { /* ignora */ } ws = null }
}

function resumoDoItem(i) {
  if (i.tipo === 'figurinha') return `${i.nome} enviou uma figurinha`
  if (i.tipo === 'procura') return `${i.nome} está te procurando!`
  if (i.tipo === 'corredor') return `${i.nome}: ${formatarLocal(i.texto)}`
  return `${i.nome}: ${i.texto}`
}

function chegouDoOutro(item) {
  avisar(item.tipo === 'procura' ? 'procura' : 'msg')
  if (!get(salaAberta)) {
    naoLidas.update(n => n + 1)
    previa.set({ texto: resumoDoItem(item), ts: Date.now() })
  }
}

// "7" vira "Corredor 7"; texto livre fica como foi digitado
export function formatarLocal(t) {
  const s = String(t || '').trim()
  return /^\d+$/.test(s) ? `Corredor ${s}` : s
}

// ---------- ações públicas ----------
export function criarSala() {
  pendente = { t: 'entrar', id: get(perfil).id, perfil: perfilParaEnvio() }
  queroSala = null
  conectar()
}

export function entrarNaSala(codigo) {
  const c = String(codigo || '').toUpperCase().replace(/[^A-Z0-9]/g, '')
  pendente = { t: 'entrar', id: get(perfil).id, codigo: c, perfil: perfilParaEnvio() }
  queroSala = null
  conectar()
}

export function sairDaSala() {
  enviar({ t: 'sair' })
  queroSala = null
  gravar(CHAVE_SALA, null)
  setTimeout(() => { encerrar(); listas.set({}); feed.set([]); naoLidas.set(0); versus.update(v => ({ ...v, status: 'fora', codigo: null, membros: [], erro: null })) }, 150)
}

export function salvarPerfil(nome, foto) {
  perfil.update(p => ({ ...p, nome: nome.trim().slice(0, 20), foto }))
  enviar({ t: 'perfil', perfil: perfilParaEnvio() })
}

export function enviarTotal({ total, itens }) {
  const chave = `${total.toFixed(2)}|${itens}`
  if (chave === ultimoEnvio) return
  if (ws && ws.readyState === WebSocket.OPEN && get(versus).status === 'online') {
    ultimoEnvio = chave
    enviar({ t: 'total', total, itens })
  }
}

// manda o carrinho atual pra outra pessoa da sala (só itens, sem fotos)
export function enviarLista(lista) {
  if (!ws || ws.readyState !== WebSocket.OPEN || get(versus).status !== 'online') return
  const itens = lista && !lista.isTemplate
    ? lista.items.map(i => ({ nome: i.nome, preco: i.preco, qty: i.qty, cat: i.cat, checked: !!i.checked }))
    : []
  const payload = { t: 'lista', nome: lista?.name || '', itens }
  const chave = JSON.stringify(payload)
  if (chave === ultimaLista) return
  ultimaLista = chave
  enviar(payload)
}

export function enviarFeed(dados) {
  enviar({ t: 'feed', ...dados })
}

export function definirMeta(valor) {
  enviar({ t: 'meta', valor })
}

export function linkDaSala(codigo) {
  return `${location.origin}/?sala=${codigo}`
}

// Reduz a foto pra um quadrado 192x192 JPEG (~10 KB) antes de enviar
export function reduzirFoto(arquivo, lado = 192) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const url = URL.createObjectURL(arquivo)
    img.onload = () => {
      const min = Math.min(img.width, img.height)
      const sx = (img.width - min) / 2
      const sy = (img.height - min) / 2
      const c = document.createElement('canvas')
      c.width = c.height = lado
      c.getContext('2d').drawImage(img, sx, sy, min, min, 0, 0, lado, lado)
      URL.revokeObjectURL(url)
      resolve(c.toDataURL('image/jpeg', 0.8))
    }
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Imagem inválida')) }
    img.src = url
  })
}

// ---------- inicialização ----------
let iniciado = false
export function iniciarVersus() {
  if (iniciado) return
  iniciado = true

  // manda o total sempre que mudar (leve: ~20 bytes)
  let t
  totalAtual.subscribe(v => {
    clearTimeout(t)
    t = setTimeout(() => enviarTotal(v), 120)
  })

  let tl
  activeList.subscribe(l => {
    clearTimeout(tl)
    tl = setTimeout(() => enviarLista(l), 200)
  })

  // volta pra sala salva
  if (queroSala?.codigo) {
    pendente = { t: 'entrar', id: get(perfil).id, codigo: queroSala.codigo, retomar: true, perfil: perfilParaEnvio() }
    conectar()
  }

  // celular acordou / voltou a rede: reconecta já
  const reconectarAgora = () => {
    if (queroSala && (!ws || ws.readyState > 1)) { tentativas = 0; agendarReconexao() }
  }
  window.addEventListener('online', reconectarAgora)
  document.addEventListener('visibilitychange', () => { if (!document.hidden) reconectarAgora() })
}

// Total dos dois somado (todos os itens, marcados ou não) + meta de gasto
export const juntos = derived([versus, totalAtual], ([$v, $t]) => {
  const eu = $v.membros.find(m => m.id === $v.euId)
  const outro = $v.membros.find(m => m.id !== $v.euId)
  const ativo = $v.status === 'online' && !!outro
  const meu = $t.total
  const total = meu + (outro?.total || 0)
  const meta = $v.meta
  return {
    ativo, total, meu, eu, outro, meta,
    sala: $v.status === 'online',
    pct: meta ? Math.min(1, total / meta) : 0,
    estourou: !!meta && total > meta,
    restante: meta ? meta - total : null
  }
})

// vibra uma vez quando passa da meta
let estourouAntes = false
juntos.subscribe(j => {
  if (j.estourou && !estourouAntes) avisar('estouro')
  estourouAntes = j.estourou
})
