// Avisos de tela aberta: vibração (Android), som curto (iPhone) e tremida na tela.
import { writable } from 'svelte/store'

export const tremer = writable(0) // incrementa a cada tremida

let ctx = null
function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext
    if (AC) ctx = new AC()
  }
  return ctx
}

// o iPhone só libera som depois de um toque do usuário
export function liberarSom() {
  const c = audio()
  if (c && c.state === 'suspended') c.resume().catch(() => {})
}
if (typeof window !== 'undefined') {
  window.addEventListener('pointerdown', liberarSom, { once: false, passive: true })
}

function bipe(freq, inicio, dur, vol = 0.18) {
  const c = audio()
  if (!c) return
  const t0 = c.currentTime + inicio
  const osc = c.createOscillator()
  const g = c.createGain()
  osc.type = 'sine'
  osc.frequency.value = freq
  g.gain.setValueAtTime(0.0001, t0)
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.02)
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
  osc.connect(g).connect(c.destination)
  osc.start(t0)
  osc.stop(t0 + dur + 0.05)
}

const temVibracao = () => typeof navigator !== 'undefined' && 'vibrate' in navigator

// tipo: 'msg' (leve) | 'procura' (forte) | 'estouro' (meta passou)
export function avisar(tipo = 'msg') {
  if (tipo === 'procura') {
    if (temVibracao()) navigator.vibrate([300, 120, 300, 120, 500])
    bipe(880, 0, 0.18); bipe(1175, 0.2, 0.18); bipe(880, 0.4, 0.18); bipe(1175, 0.6, 0.3)
    tremer.update(n => n + 1)
  } else if (tipo === 'estouro') {
    if (temVibracao()) navigator.vibrate([200, 80, 200])
    else { bipe(300, 0, 0.25); bipe(220, 0.25, 0.35) }
    tremer.update(n => n + 1)
  } else {
    if (temVibracao()) navigator.vibrate(60)
    else { bipe(1046, 0, 0.12, 0.12); bipe(1318, 0.12, 0.16, 0.12) } // iPhone: som + tremidinha
    if (!temVibracao()) tremer.update(n => n + 1)
  }
}
