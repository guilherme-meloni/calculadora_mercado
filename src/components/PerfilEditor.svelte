<script>
  import { Camera } from 'lucide-svelte'
  import { perfil, salvarPerfil, reduzirFoto } from '../lib/versus.js'
  import Avatar from './Avatar.svelte'

  export let aviso = false // pisca o campo de nome quando faltar

  let nome = $perfil.nome
  let inputFoto
  let erroFoto = ''

  async function aoEscolherFoto(e) {
    const arq = e.target.files?.[0]
    e.target.value = ''
    if (!arq) return
    try {
      erroFoto = ''
      const foto = await reduzirFoto(arq)
      salvarPerfil(nome || $perfil.nome, foto)
    } catch {
      erroFoto = 'Não consegui ler essa imagem'
    }
  }

  function salvarNome() {
    if (nome.trim() !== $perfil.nome) salvarPerfil(nome, $perfil.foto)
  }

  export function focarNome() { document.getElementById('inp-perfil-nome')?.focus() }
</script>

<div class="perfil">
  <button type="button" class="foto-btn" on:click={() => inputFoto.click()} aria-label="Escolher foto">
    <Avatar foto={$perfil.foto} nome={nome || $perfil.nome} tamanho={64} />
    <span class="cam"><Camera size={14} strokeWidth={2.5} /></span>
  </button>
  <input bind:this={inputFoto} type="file" accept="image/*" class="hidden" on:change={aoEscolherFoto} />

  <div class="campo" class:aviso>
    <label for="inp-perfil-nome">Seu nome no placar</label>
    <input
      id="inp-perfil-nome"
      type="text"
      maxlength="20"
      placeholder="ex: Gui"
      bind:value={nome}
      on:blur={salvarNome}
      on:keydown={e => e.key === 'Enter' && (salvarNome(), e.target.blur())}
      autocomplete="off"
    />
    {#if erroFoto}<span class="erro">{erroFoto}</span>{/if}
  </div>
</div>

<style>
  .perfil { display: flex; align-items: center; gap: 14px; }
  .hidden { display: none; }
  .foto-btn { position: relative; background: none; border: none; padding: 0; cursor: pointer; }
  .foto-btn:active { transform: scale(0.95); }
  .cam {
    position: absolute; right: -6px; bottom: -6px;
    width: 26px; height: 26px;
    background: var(--surface); border: 2px solid var(--ink); border-radius: 8px;
    display: flex; align-items: center; justify-content: center;
    color: var(--ink);
  }
  .campo { flex: 1; display: flex; flex-direction: column; gap: 4px; min-width: 0; }
  label { font-size: 11px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; color: var(--text3); }
  input[type="text"] {
    width: 100%;
    background: var(--surface2);
    border: 2px solid var(--ink);
    border-radius: 10px;
    padding: 11px 12px;
    font-family: inherit; font-size: 16px; font-weight: 700; color: var(--ink);
    outline: none;
  }
  input[type="text"]:focus { background: var(--surface); box-shadow: 2px 2px 0 var(--ink); }
  .campo.aviso input { animation: tremer .4s; border-color: var(--red); }
  .erro { font-size: 12px; font-weight: 700; color: var(--red); }
  @keyframes tremer { 0%,100%{transform:translateX(0)} 25%{transform:translateX(-6px)} 75%{transform:translateX(6px)} }
</style>
