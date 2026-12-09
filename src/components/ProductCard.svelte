<script>
  import { Plus, Minus, Trash2 } from 'lucide-svelte'
  import { itemsActions, appStore } from '../lib/store.js'
  import { formatBRL, parsePrice } from '../lib/utils.js'
  import { lightTap, deletar as vibrarDeletar } from '../lib/haptics.js'

  export let item

  $: subtotal = item.preco * item.qty

  async function editar() {
    const result = await window.customEditItem(item)
    if (result) {
      appStore.editItem(item.id, {
        nome: result.nome.trim(),
        preco: parsePrice(result.preco),
        cat: result.cat
      })
    }
  }

  function mais() { lightTap(); itemsActions.changeQty(item.id, 1) }
  function menos() {
    if (item.qty <= 1) { vibrarDeletar() } else { lightTap() }
    itemsActions.changeQty(item.id, -1) // com 1 unidade, o "−" vira lixeira e remove
  }
</script>

<div class="item">
  <div class="linha1">
    <button type="button" class="nome-btn" on:click={editar} aria-label="Editar {item.nome}">
      <span class="emoji">{item.cat}</span>
      <span class="nome">{item.nome}</span>
    </button>
    <span class="sub">{formatBRL(subtotal)}</span>
  </div>

  <div class="linha2">
    <button type="button" class="unit" class:sem={item.preco <= 0} on:click={editar}>
      {item.preco > 0 ? `${formatBRL(item.preco)} cada` : 'Definir preço'}
    </button>

    <div class="stepper" role="group" aria-label="Quantidade">
      <button type="button" on:click={menos} aria-label={item.qty <= 1 ? 'Remover item' : 'Diminuir'} class:lixo={item.qty <= 1}>
        {#if item.qty <= 1}<Trash2 size={16} strokeWidth={2.6} />{:else}<Minus size={16} strokeWidth={3} />{/if}
      </button>
      <span class="qty">{item.qty}</span>
      <button type="button" on:click={mais} aria-label="Aumentar"><Plus size={16} strokeWidth={3} /></button>
    </div>
  </div>
</div>

<style>
  .item {
    background: var(--surface);
    border: 2px solid var(--ink);
    border-radius: 12px;
    box-shadow: 2px 2px 0 var(--ink);
    padding: 10px 12px;
    display: flex; flex-direction: column; gap: 8px;
  }
  .item.feito { background: var(--surface2); }
  .item.feito .nome { text-decoration: line-through; opacity: .6; }
  .item.feito .sub { opacity: .6; }

  .linha1 { display: flex; align-items: center; gap: 10px; }
  .check {
    width: 28px; height: 28px; flex-shrink: 0; cursor: pointer;
    border: 2px solid var(--ink); border-radius: 8px; background: var(--surface);
    display: flex; align-items: center; justify-content: center; color: var(--ink);
  }
  .check.on { background: var(--luigi-verde); }
  .nome-btn {
    flex: 1; min-width: 0; display: flex; align-items: center; gap: 8px;
    background: none; border: none; padding: 0; cursor: pointer; text-align: left; font-family: inherit;
  }
  .emoji { font-size: 20px; line-height: 1; }
  .nome { font-weight: 800; font-size: 15px; color: var(--ink); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .sub { font-family: var(--font-display); font-weight: 800; font-size: 1.05rem; color: var(--ink); white-space: nowrap; font-variant-numeric: tabular-nums; }

  .linha2 { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding-left: 0; }
  .linha2.semcheck { padding-left: 0; }
  .unit {
    background: none; border: none; padding: 0; cursor: pointer; font-family: inherit;
    font-size: 13px; font-weight: 700; color: var(--text3); text-decoration: underline dotted;
    text-underline-offset: 3px;
  }
  .unit.sem { color: var(--ink); font-weight: 800; background: var(--luigi-lima); padding: 2px 8px; border-radius: 6px; text-decoration: none; }

  .stepper { display: flex; align-items: center; border: 2px solid var(--ink); border-radius: 10px; overflow: hidden; background: var(--surface2); }
  .stepper button {
    width: 38px; height: 34px; cursor: pointer; background: var(--surface); color: var(--ink);
    border: none; display: flex; align-items: center; justify-content: center;
  }
  .stepper button:active { background: var(--luigi-lima); }
  .stepper button.lixo { color: var(--red); }
  .qty { min-width: 34px; text-align: center; font-family: var(--font-display); font-weight: 800; font-size: 15px; color: var(--ink); border-left: 2px solid var(--ink); border-right: 2px solid var(--ink); line-height: 30px; }
</style>
