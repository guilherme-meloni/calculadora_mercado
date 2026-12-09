<script>
  import { MessageCircle } from 'lucide-svelte'
  import { versus, naoLidas, salaPainel, abrirSala } from '../lib/versus.js'
  import { bottomSheetOpen } from '../lib/store.js'

  // some quando outra tela está aberta por cima (adicionar manual, scanner, histórico…)
  $: visivel = $versus.status === 'online' && !$salaPainel.aberto && !$bottomSheetOpen
  let balancar = false
  let anterior = 0
  $: if ($naoLidas > anterior) { balancar = true; setTimeout(() => balancar = false, 700) }
  $: anterior = $naoLidas
</script>

{#if visivel}
  <button class="sala" class:balancar on:click={() => abrirSala()} aria-label="Abrir a sala (chat)">
    <MessageCircle size={24} strokeWidth={2.6} />
    {#if $naoLidas > 0}<span class="badge">{$naoLidas > 9 ? '9+' : $naoLidas}</span>{/if}
  </button>
{/if}

<style>
  .sala {
    position: fixed; z-index: 180; right: 14px; bottom: calc(86px + env(safe-area-inset-bottom, 0px));
    width: 54px; height: 54px; cursor: pointer;
    background: var(--luigi-lima); color: var(--ink);
    border: 2px solid var(--ink); border-radius: 16px; box-shadow: 3px 3px 0 var(--ink);
    display: flex; align-items: center; justify-content: center;
  }
  .sala:active { transform: translate(2px, 2px); box-shadow: 1px 1px 0 var(--ink); }
  .sala.balancar { animation: balanca .6s ease; }
  .badge {
    position: absolute; top: -8px; right: -8px; min-width: 22px; height: 22px; padding: 0 5px;
    background: var(--red); color: #fff; border: 2px solid var(--ink); border-radius: 999px;
    font-family: var(--font-display); font-weight: 800; font-size: 12px;
    display: flex; align-items: center; justify-content: center;
  }
  @keyframes balanca { 0%, 100% { transform: rotate(0); } 20% { transform: rotate(-14deg) scale(1.1); } 40% { transform: rotate(12deg) scale(1.1); } 60% { transform: rotate(-8deg); } 80% { transform: rotate(5deg); } }
  @media (min-width: 768px) { .sala { bottom: 20px; right: 20px; } }
</style>
