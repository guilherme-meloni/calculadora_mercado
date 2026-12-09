<script>
  import TotalBar from './TotalBar.svelte'
  import InputCard from './InputCard.svelte'
  import ItemList from './ItemList.svelte'
</script>

<div class="compra">
  <TotalBar />
  <InputCard />
  <ItemList />
</div>

<style>
  .compra { display: flex; flex-direction: column; gap: 14px; }
</style>
