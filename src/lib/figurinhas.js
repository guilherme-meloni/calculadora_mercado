// Coleção de figurinhas guardada no aparelho (IndexedDB).
import { writable } from 'svelte/store'

const BANCO = 'mercado_figurinhas'
const LOJA = 'f'
const IMG_MAX_CHARS = 84_000 // mesmo limite do servidor (~60 KB de imagem)

export const colecao = writable([]) // [{ id, img, ts }] mais novas primeiro

function abrir() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(BANCO, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(LOJA, { keyPath: 'id' })
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

function tx(modo, fn) {
  return abrir().then(db => new Promise((resolve, reject) => {
    const t = db.transaction(LOJA, modo)
    const r = fn(t.objectStore(LOJA))
    t.oncomplete = () => resolve(r?.result)
    t.onerror = () => reject(t.error)
  }))
}

// hash rápido só pra identificar a mesma imagem
export function idDaImagem(img) {
  let h = 5381
  for (let i = 0; i < img.length; i += 7) h = ((h << 5) + h + img.charCodeAt(i)) | 0
  return `${(h >>> 0).toString(36)}-${img.length.toString(36)}`
}

export async function carregarColecao() {
  try {
    const todas = await tx('readonly', s => s.getAll())
    colecao.set((todas || []).sort((a, b) => b.ts - a.ts))
  } catch { colecao.set([]) }
}

export async function salvarFigurinha(img) {
  const f = { id: idDaImagem(img), img, ts: Date.now() }
  try { await tx('readwrite', s => s.put(f)) } catch { /* sem IndexedDB */ }
  colecao.update(l => [f, ...l.filter(x => x.id !== f.id)])
  return f
}

export async function removerFigurinha(id) {
  try { await tx('readwrite', s => s.delete(id)) } catch { /* ignora */ }
  colecao.update(l => l.filter(x => x.id !== id))
}

// Foto -> figurinha: mantém o formato da imagem, borda branca de adesivo, JPEG leve.
// Os cantos arredondados vêm do CSS (border-radius) — sem transparência, sem IA.
export function criarFigurinha(arquivo) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const url = URL.createObjectURL(arquivo)
    img.onload = () => {
      URL.revokeObjectURL(url)
      const tentativas = [[256, 0.85], [256, 0.7], [208, 0.7], [176, 0.6], [144, 0.55]]
      for (const [lado, qualidade] of tentativas) {
        const escala = Math.min(1, lado / Math.max(img.width, img.height))
        const w = Math.max(1, Math.round(img.width * escala))
        const h = Math.max(1, Math.round(img.height * escala))
        const borda = Math.max(6, Math.round(lado * 0.045))
        const c = document.createElement('canvas')
        c.width = w + borda * 2
        c.height = h + borda * 2
        const g = c.getContext('2d')
        g.fillStyle = '#FFFFFF'
        g.fillRect(0, 0, c.width, c.height)
        g.imageSmoothingQuality = 'high'
        g.drawImage(img, borda, borda, w, h)
        const out = c.toDataURL('image/jpeg', qualidade)
        if (out.length <= IMG_MAX_CHARS) return resolve(out)
      }
      reject(new Error('Imagem muito pesada'))
    }
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Imagem inválida')) }
    img.src = url
  })
}
