<script>
  import { Share2, Flag, Target, ChevronRight } from 'lucide-svelte'
  import { items, activeList, appStore, toast } from '../lib/store.js'
  import { formatBRL } from '../lib/utils.js'
  import { shareOnWhatsApp } from '../lib/shareUtils.js'
  import { juntos, abrirSala } from '../lib/versus.js'
  import { success } from '../lib/haptics.js'

  $: total = $items.reduce((a, i) => a + i.preco * i.qty, 0)
  $: count = $items.length
  $: units = $items.reduce((a, i) => a + i.qty, 0)

  $: j = $juntos
  $: diff = j.ativo ? total - (j.outro.total || 0) : 0
  $: corBarra = j.estourou ? 'estourou' : j.pct >= 0.85 ? 'perto' : ''

  async function handleFinalize() {
    let msg = `Finalizar esta compra de ${formatBRL(total)}? Ela vai pro histórico e você começa uma nova, vazia.`
    if (j.ativo) {
      msg = `Placar final: você ${formatBRL(total)} × ${j.outro.nome} ${formatBRL(j.outro.total || 0)}.\nJuntos: ${formatBRL(j.total)}.\n\n` + msg
    }
    if (await window.customConfirm(msg)) {
      appStore.archiveList($activeList.id)
      success()
      toast.set({ texto: 'Compra salva no histórico. Nova compra pronta!', ts: Date.now() })
    }
  }
</script>

<div class="totalbar" role="region" aria-label="Resumo da compra" aria-live="polite">
  <div class="linha">
    <div class="valor-box">
      <span class="rotulo">Total</span>
      <span class="valor">{formatBRL(total)}</span>
      <span class="sub">{count} {count === 1 ? 'item' : 'itens'}{#if units !== count} · {units} unidades{/if}</span>
    </div>

    {#if count > 0}
      <div class="acoes">
        <button class="mini" on:click={() => shareOnWhatsApp($activeList)} aria-label="Compartilhar lista"><Share2 size={18} strokeWidth={2.6} /></button>
        <button class="finalizar" on:click={handleFinalize}><Flag size={16} strokeWidth={2.8} /> Finalizar</button>
      </div>
    {/if}
  </div>

  {#if j.sala}
    <div class="duelo" class:ganhando={diff > 0}>
      <span class="placar">
        {#if !j.ativo}
          Aguardando a outra pessoa…
        {:else if Math.abs(diff) < 0.005}
          Empate com {j.outro.nome} ({formatBRL(j.outro.total || 0)})
        {:else if diff > 0}
          Na frente de {j.outro.nome} por {formatBRL(diff)}
        {:else}
          {j.outro.nome} na frente por {formatBRL(-diff)}
        {/if}
      </span>
      {#if j.ativo}<span class="juntos">Juntos: <b>{formatBRL(j.total)}</b></span>{/if}
    </div>

    {#if j.meta}
      <button class="meta {corBarra}" on:click={() => abrirSala('meta')} aria-label="Editar meta de gasto">
        <span class="trilho"><span class="enche" style="width:{Math.max(2, j.pct * 100)}%"></span></span>
        <span class="meta-txt">
          {#if j.estourou}
            Estourou a meta de {formatBRL(j.meta)} em {formatBRL(-j.restante)}
          {:else}
            Faltam {formatBRL(j.restante)} da meta de {formatBRL(j.meta)}
          {/if}
        </span>
      </button>
    {:else}
      <button class="meta vazia" on:click={() => abrirSala('meta')}>
        <Target size={14} strokeWidth={3} /> Definir meta de gasto juntos <ChevronRight size={14} strokeWidth={3} />
      </button>
    {/if}
  {/if}
</div>

<style>
  .totalbar {
    position: sticky;
    top: calc(68px + env(safe-area-inset-top, 0px));
    z-index: 150;
    background: var(--gradiente);
    border: 2px solid var(--ink);
    border-radius: 14px;
    box-shadow: 3px 3px 0 var(--ink);
    overflow: hidden;
  }
  .linha { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 12px 14px; }
  .valor-box { display: flex; flex-direction: column; min-width: 0; }
  .rotulo { font-size: 11px; font-weight: 800; letter-spacing: .1em; text-transform: uppercase; color: var(--ink); }
  .valor {
    font-family: var(--font-display); font-weight: 800; font-size: 2.1rem; line-height: 1.05;
    color: var(--ink); font-variant-numeric: tabular-nums; white-space: nowrap;
  }
  .sub { font-size: 12px; font-weight: 700; color: var(--ink); }
  .acoes { display: flex; align-items: center; gap: 8px; flex-shrink: 0; }
  .mini {
    width: 40px; height: 40px; border-radius: 10px; cursor: pointer;
    background: var(--surface); color: var(--ink); border: 2px solid var(--ink);
    display: flex; align-items: center; justify-content: center;
  }
  .finalizar {
    display: inline-flex; align-items: center; gap: 6px; cursor: pointer;
    background: var(--ink); color: var(--luigi-bege);
    border: 2px solid var(--ink); border-radius: 10px;
    font-family: var(--font-display); font-weight: 800; font-size: .95rem;
    padding: 0 14px; height: 40px;
  }
  .mini:active, .finalizar:active { transform: scale(.94); }

  .duelo {
    border-top: 2px solid var(--ink);
    background: var(--surface);
    padding: 7px 14px;
    font-size: 13px; font-weight: 800; color: var(--ink);
    display: flex; align-items: center; justify-content: space-between; gap: 10px;
  }
  .duelo.ganhando { background: var(--luigi-lima); }
  .placar { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .juntos { flex-shrink: 0; font-weight: 700; }
  .juntos b { font-family: var(--font-display); font-weight: 800; font-size: 14px; }

  .meta {
    width: 100%; cursor: pointer; font-family: inherit; text-align: left;
    background: var(--surface); border: none; border-top: 2px solid var(--ink);
    padding: 8px 14px 9px; display: flex; flex-direction: column; gap: 5px; color: var(--ink);
  }
  .meta.vazia { flex-direction: row; align-items: center; gap: 6px; font-size: 12px; font-weight: 800; padding: 8px 14px; }
  .trilho { display: block; height: 12px; border: 2px solid var(--ink); border-radius: 7px; background: var(--surface2); overflow: hidden; }
  .enche { display: block; height: 100%; background: var(--gradiente); border-right: 2px solid var(--ink); transition: width .45s ease, background .3s; }
  .meta.perto .enche { background: var(--yellow); }
  .meta.estourou .enche { background: var(--red); }
  .meta.estourou .meta-txt { color: var(--red); }
  .meta-txt { font-size: 12px; font-weight: 800; }
</style>
