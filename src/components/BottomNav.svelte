<script>
  import { Home, Clock, Package, ShoppingCart, Plus } from 'lucide-svelte'
  import { activeView, bottomSheetContent, bottomSheetOpen } from '../lib/store.js'
  import { lightTap } from '../lib/haptics.js'

  let mostrarEscolha = false

  function irPara(view) {
    lightTap()
    mostrarEscolha = false
    activeView.set(view)
  }

  function abrirPainel(nome) {
    lightTap()
    mostrarEscolha = false
    bottomSheetContent.set(nome)
    bottomSheetOpen.set(true)
  }

  function toggleEscolha() {
    lightTap()
    mostrarEscolha = !mostrarEscolha
  }
</script>

{#if mostrarEscolha}
  <div class="fundo" on:click={() => mostrarEscolha = false}></div>
  <div class="escolha">
    <button on:click={() => abrirPainel('scanner')}>Escanear código de barras</button>
    <button on:click={() => abrirPainel('manual')}>Digitar manualmente</button>
  </div>
{/if}

<nav class="nav" aria-label="Navegação principal">
  <button class:ativo={$activeView === 'home'} on:click={() => irPara('home')}>
    <span class="ic"><Home size={20} strokeWidth={2.4} /></span><span class="tx">Início</span>
  </button>
  <button class:ativo={$activeView === 'calculadora'} on:click={() => irPara('calculadora')}>
    <span class="ic"><ShoppingCart size={20} strokeWidth={2.4} /></span><span class="tx">Compra</span>
  </button>

  <div class="vao"></div>

  <button on:click={() => abrirPainel('history')}>
    <span class="ic"><Clock size={20} strokeWidth={2.4} /></span><span class="tx">Histórico</span>
  </button>
  <button on:click={() => abrirPainel('products')}>
    <span class="ic"><Package size={20} strokeWidth={2.4} /></span><span class="tx">Dados</span>
  </button>
</nav>

<button class="fab" on:click={toggleEscolha} aria-label="Adicionar produto">
  <Plus size={28} strokeWidth={3.2} />
</button>

<style>
  .nav {
    position: fixed; left: 0; right: 0; bottom: 0; z-index: 200;
    height: calc(64px + env(safe-area-inset-bottom, 0px));
    padding-bottom: env(safe-area-inset-bottom, 0px);
    background: var(--surface); border-top: 2px solid var(--ink);
    display: flex; align-items: center; justify-content: space-around; padding-left: 4px; padding-right: 4px;
  }
  .nav button {
    width: 62px; display: flex; flex-direction: column; align-items: center; gap: 2px;
    background: none; border: none; cursor: pointer; font-family: inherit; color: var(--ink); padding: 0;
  }
  .ic { width: 42px; height: 28px; border-radius: 8px; border: 2px solid transparent; display: flex; align-items: center; justify-content: center; }
  .ativo .ic { background: var(--luigi-lima); border-color: var(--ink); box-shadow: 2px 2px 0 var(--ink); }
  .tx { font-size: 10px; font-weight: 800; letter-spacing: .02em; }
  .vao { width: 64px; }

  .fab {
    position: fixed; left: 50%; transform: translateX(-50%); z-index: 210;
    bottom: calc(30px + env(safe-area-inset-bottom, 0px));
    width: 58px; height: 58px; border-radius: 16px; cursor: pointer;
    background: var(--accent); color: var(--on-accent);
    border: 2px solid var(--ink); box-shadow: 3px 3px 0 var(--ink);
    display: flex; align-items: center; justify-content: center;
  }
  .fab:active { transform: translateX(-50%) translate(2px, 2px); box-shadow: 1px 1px 0 var(--ink); }

  .fundo { position: fixed; inset: 0; background: rgba(20, 48, 31, .45); z-index: 300; }
  .escolha {
    position: fixed; left: 50%; transform: translateX(-50%); z-index: 301;
    bottom: calc(100px + env(safe-area-inset-bottom, 0px));
    width: 88%; max-width: 320px; display: flex; flex-direction: column; gap: 10px;
    background: var(--surface); border: 2px solid var(--ink); border-radius: 14px; box-shadow: 4px 4px 0 var(--ink); padding: 12px;
  }
  .escolha button {
    padding: 14px; cursor: pointer; font-family: var(--font-display); font-weight: 800; font-size: 1rem; color: var(--ink);
    background: var(--surface2); border: 2px solid var(--ink); border-radius: 10px; text-align: left;
  }
  .escolha button:active { background: var(--luigi-lima); }

  @media (min-width: 768px) { .nav, .fab { display: none; } }
</style>
