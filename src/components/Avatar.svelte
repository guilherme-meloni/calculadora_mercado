<script>
  export let foto = null
  export let nome = ''
  export let tamanho = 48
  $: inicial = (nome || '?').trim().charAt(0).toUpperCase()
</script>

<div class="avatar" style="width:{tamanho}px;height:{tamanho}px;font-size:{tamanho * 0.45}px">
  {#if foto}
    <img src={foto} alt={nome} />
  {:else}
    <span>{inicial}</span>
  {/if}
</div>

<style>
  .avatar {
    flex-shrink: 0;
    border: 2px solid var(--ink);
    border-radius: 12px;
    background: var(--luigi-lima);
    overflow: hidden;
    display: flex; align-items: center; justify-content: center;
    font-family: var(--font-display);
    font-weight: 800;
    color: var(--ink);
  }
  img { width: 100%; height: 100%; object-fit: cover; display: block; }
</style>
