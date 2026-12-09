<script>
  import { items, sortOrder } from '../lib/store.js'
  import ProductCard from './ProductCard.svelte'

</script>

{#if $items.length === 0}
  <div class="empty">
    
    <div class="empty-title">Carrinho vazio</div>
    <div class="empty-sub">
      Escreva o nome e o preço acima e toque em +.
    </div>
  </div>
{:else}
  <div class="list-header">
    <div class="sec">Itens da compra</div>
    
    <div class="sort-box">
      <select bind:value={$sortOrder} class="sort-select">
        <option value="default">Padrão</option>
        <option value="name">Alfabética</option>
        <option value="price-desc">R$ Maior</option>
        <option value="price-asc">R$ Menor</option>
      </select>
    </div>
  </div>

  <div class="list">
    {#each $items as item (item.id)}
      <ProductCard {item} />
    {/each}
  </div>
{/if}

<style>
  .list-header { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 4px 2px 0; }
  .sec { flex: 1; min-width: 0; font-family: var(--font-display); font-weight: 800; font-size: 1.05rem; color: var(--ink); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .sort-select {
    background: var(--surface); border: 2px solid var(--ink); border-radius: 8px;
    padding: 6px 8px; font-family: inherit; font-weight: 700; font-size: 13px; color: var(--ink);
  }
  .list { display: flex; flex-direction: column; gap: 10px; }
  .empty { text-align: center; padding: 28px 16px; border: 2px dashed var(--ink); border-radius: 14px; }
  .empty-icon { font-size: 34px; margin-bottom: 6px; }
  .empty-title { font-family: var(--font-display); font-weight: 800; font-size: 1.1rem; color: var(--ink); }
  .empty-sub { font-size: 13px; font-weight: 600; color: var(--text3); margin-top: 4px; line-height: 1.4; }
</style>
