// Temas de cor. Cada tema define 6 cores base; o resto (bordas, texto suave,
// campos) é derivado delas no design-system.css com color-mix.
import { writable, get } from 'svelte/store'

export const TEMAS = [
  { id: 'luigi',         nome: 'Luigi',          vibe: 'Verde de bloco',    bg: '#FFE3B3', surface: '#FFFAEF', ink: '#14301F', primary: '#30B155', onPrimary: '#14301F', accent: '#C2DD6C', ok: '#79CE67', gradiente: 'linear-gradient(90deg, #FFE3B3 0%, #30B155 100%)' },
  { id: 'retro-pop',     nome: 'Retro Pop',      vibe: 'Nostalgia fofa',    bg: '#E4BCC4', surface: '#FFFFFF', ink: '#492716', primary: '#DF6390', onPrimary: '#FFFFFF', accent: '#86DBDE' },
  { id: 'neon-dream',    nome: 'Neon Dream',     vibe: 'Y2K vibrante',      bg: '#FFDDBD', surface: '#FFFFFF', ink: '#522196', primary: '#FF62BB', onPrimary: '#FFFFFF', accent: '#5FBBEF' },
  { id: 'sugar-rush',    nome: 'Sugar Rush',     vibe: 'Macarons',          bg: '#FEFDB2', surface: '#FFFFFF', ink: '#FF3197', primary: '#6CEBEF', onPrimary: '#111111', accent: '#FFAC8F' },
  { id: 'sakura-cafe',   nome: 'Sakura Café',    vibe: 'Aconchego',         bg: '#FCE4EC', surface: '#FFFFFF', ink: '#443025', primary: '#EC9C9D', onPrimary: '#443025', accent: '#AA7F66' },
  { id: 'vintage-floral',nome: 'Vintage Floral', vibe: 'Jardim clássico',   bg: '#E0E4E7', surface: '#FFFFFF', ink: '#4A6B63', primary: '#CB96BA', onPrimary: '#FFFFFF', accent: '#9BBCAC' },
  { id: 'summer-pool',   nome: 'Summer Pool',    vibe: 'Dia de piscina',    bg: '#EAF8F9', surface: '#FFFFFF', ink: '#227E9D', primary: '#FD50A4', onPrimary: '#FFFFFF', accent: '#51ACC5' },
]

const CHAVE = 'mercado_tema'
const CHAVE_VARS = 'mercado_tema_vars' // lido pelo script do index.html pra não piscar

export function varsDoTema(t) {
  return {
    '--bg': t.bg,
    '--surface': t.surface,
    '--ink': t.ink,
    '--text': t.ink,
    '--accent': t.primary,
    '--on-accent': t.onPrimary,
    '--luigi-bege': t.bg,
    '--luigi-lima': t.accent,
    '--luigi-verde': t.ok || t.accent,
    '--luigi-escuro': t.primary,
    '--gradiente': t.gradiente || `linear-gradient(90deg, ${t.bg} 0%, ${t.accent} 55%, ${t.primary} 100%)`,
  }
}

function aplicar(t) {
  const vars = varsDoTema(t)
  const el = document.documentElement
  for (const [k, v] of Object.entries(vars)) el.style.setProperty(k, v)
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t.bg)
  try {
    localStorage.setItem(CHAVE, t.id)
    localStorage.setItem(CHAVE_VARS, JSON.stringify({ vars, bg: t.bg }))
  } catch { /* modo privado */ }
}

function lerSalvo() {
  try { return TEMAS.find(t => t.id === localStorage.getItem(CHAVE)) || TEMAS[0] } catch { return TEMAS[0] }
}

export const temaAtual = writable(lerSalvo())

export function escolherTema(id) {
  const t = TEMAS.find(x => x.id === id)
  if (!t) return
  const el = document.documentElement
  el.classList.add('trocando-tema')
  aplicar(t)
  temaAtual.set(t)
  setTimeout(() => el.classList.remove('trocando-tema'), 500)
}

export function sortearTema() {
  const atual = get(temaAtual).id
  const outros = TEMAS.filter(t => t.id !== atual)
  escolherTema(outros[Math.floor(Math.random() * outros.length)].id)
}

export function iniciarTema() { aplicar(get(temaAtual)) }
