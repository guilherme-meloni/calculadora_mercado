<script>
  import { itemsActions, activeList, bottomSheetContent, bottomSheetOpen, ultimoAdicionado } from '../lib/store.js'
  import { parsePrice } from '../lib/utils.js'
  import { Plus, ScanBarcode } from 'lucide-svelte'

  const CATS = ['🛒','🥩','🥬','🥛','🧴','🍞','🧃','🧹','🐾']
  let selCat = '🛒'
  let nome = ''
  let preco = ''
  let focused = false
  let shake = false
  let avisoTexto = null
  let avisoTimeout

  $: isTemplate = $activeList?.isTemplate || false

  $: if ($ultimoAdicionado) {
    avisoTexto = `✅ ${$ultimoAdicionado.nome} adicionado à lista`
    clearTimeout(avisoTimeout)
    avisoTimeout = setTimeout(() => avisoTexto = null, 2500)
  }

  function abrirScanner() {
    bottomSheetContent.set('scanner')
    bottomSheetOpen.set(true)
  }

  function add() {
    const p = parsePrice(preco)
    if (!nome.trim() || p <= 0) {
      shake = true
      setTimeout(() => shake = false, 450)
      return
    }
    itemsActions.add(nome.trim(), p, selCat)
    nome = ''
    preco = ''
  }

  function onKey(e) {
    if (e.key === 'Enter') add()
  }

  async function openEmojiPicker() {
    const emoji = await window.customPrompt('Qual emoji deseja usar?');
    if (emoji) selCat = emoji;
  }
</script>

<div class="card" class:shake>
  <div class="linha">
    <button class="scan" on:click={abrirScanner} aria-label="Escanear código de barras" title="Escanear código de barras">
      <ScanBarcode size={22} strokeWidth={2.4} />
    </button>
    <input
      id="inp-nome"
      class="in-nome"
      type="text"
      placeholder="Produto"
      aria-label="Nome do produto"
      bind:value={nome}
      on:keydown={onKey}
      autocomplete="off"
      autocorrect="off"
    />
    <input
      id="inp-preco"
      class="in-preco"
      type="text"
      inputmode="decimal"
      placeholder="0,00"
      aria-label={isTemplate ? 'Preço estimado' : 'Preço'}
      bind:value={preco}
      on:keydown={onKey}
      autocomplete="off"
    />
    <button class="add" on:click={add} aria-label="Adicionar" class:is-template={isTemplate}>
      <Plus size={24} strokeWidth={3.2} />
    </button>
  </div>

  <div class="cats" role="group" aria-label="Categoria">
    {#each CATS as c}
      <button class="cat" class:active={selCat === c} on:click={() => selCat = c} title={c}>{c}</button>
    {/each}
    <button class="cat" on:click={openEmojiPicker} title="Outro emoji" aria-label="Outro emoji">+</button>
  </div>

  {#if avisoTexto}
    <p class="aviso-adicionado">{avisoTexto}</p>
  {/if}
</div>

<style>
  .card {
    background: var(--surface);
    border: 2px solid var(--ink);
    border-radius: 14px;
    box-shadow: 3px 3px 0 var(--ink);
    padding: 12px;
    display: flex; flex-direction: column; gap: 10px;
  }
  .card.shake { animation: shakeAnim 0.4s ease; }
  @keyframes shakeAnim {
    0%,100% { transform: translateX(0); }
    15% { transform: translateX(-7px); } 35% { transform: translateX(7px); }
    55% { transform: translateX(-4px); } 75% { transform: translateX(4px); }
  }

  .linha { display: flex; gap: 8px; align-items: stretch; }
  .scan, .add {
    width: 46px; flex-shrink: 0; cursor: pointer;
    border: 2px solid var(--ink); border-radius: 10px;
    display: flex; align-items: center; justify-content: center; color: var(--ink);
  }
  .scan { background: var(--luigi-lima); }
  .add { background: var(--accent); color: var(--on-accent); box-shadow: 2px 2px 0 var(--ink); }
  .add.is-template { background: var(--yellow); }
  .scan:active { transform: scale(.94); }
  .add:active { transform: translate(2px, 2px); box-shadow: none; }

  input {
    min-width: 0;
    background: var(--surface2);
    border: 2px solid var(--ink);
    border-radius: 10px;
    padding: 0 12px; height: 46px;
    font-family: inherit; font-size: 16px; font-weight: 700; color: var(--ink);
    outline: none; -webkit-appearance: none;
  }
  input::placeholder { color: var(--text3); opacity: .55; font-weight: 600; }
  input:focus { background: var(--surface); box-shadow: 2px 2px 0 var(--ink); }
  .in-nome { flex: 1; }
  .in-preco { width: 86px; flex-shrink: 0; text-align: right; font-family: var(--font-display); font-weight: 800; }

  .cats { display: flex; gap: 6px; overflow-x: auto; padding: 2px 2px 4px; }
  .cat {
    flex-shrink: 0; width: 38px; height: 34px; cursor: pointer;
    background: var(--surface); border: 2px solid var(--border); border-radius: 8px;
    font-size: 18px; line-height: 1; font-family: inherit; font-weight: 800; color: var(--ink);
    display: flex; align-items: center; justify-content: center;
  }
  .cat.active { border-color: var(--ink); background: var(--luigi-lima); box-shadow: 2px 2px 0 var(--ink); }
  .cat:active { transform: scale(.92); }

  .aviso-adicionado {
    margin: 0; font-size: 13px; font-weight: 800; color: var(--ink);
    background: var(--luigi-lima); border-radius: 8px; padding: 6px 10px;
  }
</style>
