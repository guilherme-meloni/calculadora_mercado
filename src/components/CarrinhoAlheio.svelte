<script>
  import { Check, ChevronDown } from 'lucide-svelte'
  import { formatBRL } from '../lib/utils.js'

  export let nome = ''
  export let lista = null
  export let aberto = false

  $: itens = lista?.itens ?? []
  $: pegos = itens.filter(i => i.checked).length
</script>

<div class="wrap">
  <button class="cabeca" on:click={() => aberto = !aberto} aria-expanded={aberto}>
    <span>Compras de {nome}</span>
    <span class="meta">{itens.length} {itens.length === 1 ? 'item' : 'itens'}{#if itens.length} · {pegos} no carrinho{/if}</span>
    <span class="seta" class:aberto><ChevronDown size={18} strokeWidth={3} /></span>
  </button>

  {#if aberto}
    <ul class="itens">
      {#each [...itens].reverse() as i}
        <li class:feito={i.checked}>
          <span class="chk">{#if i.checked}<Check size={12} strokeWidth={4} />{/if}</span>
          <span class="emoji">{i.cat}</span>
          <span class="nome">{i.nome}</span>
          <span class="qtd">{i.qty}× {formatBRL(i.preco)}</span>
          <span class="sub">{formatBRL(i.preco * i.qty)}</span>
        </li>
      {:else}
        <li class="vazio">{nome} ainda não adicionou nada.</li>
      {/each}
    </ul>
  {/if}
</div>

<style>
  .wrap { border: 2px solid var(--ink); border-radius: 12px; background: var(--surface); box-shadow: 2px 2px 0 var(--ink); overflow: hidden; }
  .cabeca {
    width: 100%; display: flex; align-items: center; gap: 10px; cursor: pointer;
    background: var(--luigi-lima); border: none; padding: 10px 12px; font-family: inherit; text-align: left; color: var(--ink);
  }
  .cabeca > span:first-child { font-family: var(--font-display); font-weight: 800; font-size: .95rem; }
  .meta { flex: 1; font-size: 12px; font-weight: 700; text-align: right; }
  .seta { display: flex; transition: transform .2s; }
  .seta.aberto { transform: rotate(180deg); }
  .itens { list-style: none; margin: 0; padding: 4px 12px 8px; max-height: 320px; overflow-y: auto; }
  li { display: grid; grid-template-columns: 18px 22px 1fr auto; column-gap: 8px; align-items: center; padding: 8px 0; border-bottom: 1.5px dashed var(--border); }
  li:last-child { border-bottom: none; }
  li.feito .nome { text-decoration: line-through; opacity: .6; }
  .chk { width: 18px; height: 18px; border: 2px solid var(--ink); border-radius: 5px; display: flex; align-items: center; justify-content: center; background: var(--surface2); color: var(--ink); }
  li.feito .chk { background: var(--luigi-verde); }
  .emoji { font-size: 16px; }
  .nome { font-weight: 800; font-size: 14px; color: var(--ink); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .sub { font-family: var(--font-display); font-weight: 800; font-size: .95rem; color: var(--ink); font-variant-numeric: tabular-nums; }
  .qtd { grid-column: 3; grid-row: 2; font-size: 12px; font-weight: 600; color: var(--text3); }
  li > .sub { grid-column: 4; grid-row: 1 / span 2; }
  .vazio { display: block; text-align: center; font-weight: 700; color: var(--text3); font-size: 13px; }
</style>
