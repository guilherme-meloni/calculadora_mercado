<script>
  import { Check, Dices, X } from 'lucide-svelte'
  import { TEMAS, temaAtual, escolherTema, sortearTema } from '../lib/temas.js'
  import { lightTap } from '../lib/haptics.js'

  export let aberto = false

  function fechar() { aberto = false }
  function escolher(id) { lightTap(); escolherTema(id) }
  function sortear() { lightTap(); sortearTema() }
</script>

<svelte:window on:keydown={e => e.key === 'Escape' && fechar()} />

{#if aberto}
  <div class="fundo" on:click={fechar}></div>
  <div class="painel" role="dialog" aria-label="Escolher tema">
    <div class="topo">
      <h3>Escolha seu clima</h3>
      <button class="x" on:click={fechar} aria-label="Fechar"><X size={16} strokeWidth={3} /></button>
    </div>

    <div class="grade">
      {#each TEMAS as t (t.id)}
        <button
          class="tema"
          class:ativo={$temaAtual.id === t.id}
          on:click={() => escolher(t.id)}
          aria-pressed={$temaAtual.id === t.id}
          style="--p-bg:{t.bg};--p-surface:{t.surface};--p-ink:{t.ink};--p-primary:{t.primary};--p-accent:{t.accent};--p-on:{t.onPrimary}"
        >
          <!-- mini app: fundo, cartão, botão e destaque -->
          <span class="mini">
            <span class="mini-card">
              <i class="linha"></i><i class="linha curta"></i>
              <span class="mini-btn"><i class="mini-on"></i></span>
            </span>
            <span class="mini-acc"></span>
          </span>
          <span class="nome">{t.nome}</span>
          <span class="vibe">{t.vibe}</span>
          {#if $temaAtual.id === t.id}<span class="ok"><Check size={13} strokeWidth={4} /></span>{/if}
        </button>
      {/each}
    </div>

    <button class="sorteio" on:click={sortear}><Dices size={20} strokeWidth={2.5} /> Me surpreenda</button>
  </div>
{/if}

<style>
  .fundo { position: fixed; inset: 0; z-index: 250; background: rgba(20, 20, 20, .35); }
  .painel {
    position: fixed; z-index: 260;
    top: calc(68px + env(safe-area-inset-top, 0px)); right: 10px; left: 10px; max-width: 420px; margin-left: auto;
    background: var(--surface); border: 2px solid var(--ink); border-radius: 14px; box-shadow: 4px 4px 0 var(--ink);
    padding: 14px; animation: popIn .22s ease;
    max-height: calc(100dvh - 90px); overflow-y: auto;
  }
  .topo { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
  h3 { font-size: 1.15rem; }
  .x { width: 32px; height: 32px; border: 2px solid var(--ink); border-radius: 8px; background: var(--surface); color: var(--ink); cursor: pointer; display: flex; align-items: center; justify-content: center; }

  .grade { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; }
  .tema {
    position: relative; text-align: left; cursor: pointer; font-family: inherit;
    background: var(--surface); border: 2px solid var(--border); border-radius: 12px; padding: 8px;
    display: flex; flex-direction: column; gap: 2px;
    transition: transform .12s, box-shadow .12s;
  }
  .tema:hover { transform: translateY(-2px); }
  .tema:active { transform: scale(.95); }
  .tema.ativo { border-color: var(--ink); box-shadow: 3px 3px 0 var(--ink); }

  .mini { position: relative; height: 62px; border-radius: 8px; background: var(--p-bg); border: 2px solid var(--p-ink); margin-bottom: 6px; overflow: hidden; }
  .mini-card { position: absolute; left: 8px; top: 8px; right: 30px; bottom: 8px; background: var(--p-surface); border: 2px solid var(--p-ink); border-radius: 6px; padding: 5px; display: flex; flex-direction: column; gap: 3px; }
  .linha { display: block; height: 4px; border-radius: 3px; background: var(--p-ink); }
  .linha.curta { width: 55%; opacity: .5; }
  .mini-btn { margin-top: auto; height: 12px; border-radius: 4px; background: var(--p-primary); border: 1.5px solid var(--p-ink); display: flex; align-items: center; justify-content: center; }
  .mini-on { display: block; width: 14px; height: 3px; border-radius: 2px; background: var(--p-on); }
  .mini-acc { position: absolute; right: 7px; top: 9px; width: 16px; height: 16px; border-radius: 50%; background: var(--p-accent); border: 2px solid var(--p-ink); }

  .nome { font-family: var(--font-display); font-weight: 800; font-size: .95rem; color: var(--ink); }
  .vibe { font-size: 11px; font-weight: 700; color: var(--text3); }
  .ok { position: absolute; top: 12px; left: 12px; width: 20px; height: 20px; border-radius: 6px; background: var(--ink); color: var(--surface); display: flex; align-items: center; justify-content: center; }

  .sorteio {
    margin-top: 12px; width: 100%; padding: 12px; cursor: pointer;
    display: flex; align-items: center; justify-content: center; gap: 8px;
    font-family: var(--font-display); font-weight: 800; font-size: 1rem;
    background: var(--accent); color: var(--on-accent); border: 2px solid var(--ink); border-radius: 10px; box-shadow: 2px 2px 0 var(--ink);
  }
  .sorteio:active { transform: translate(2px, 2px); box-shadow: none; }
</style>
