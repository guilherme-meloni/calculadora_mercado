<script>
  import { activeList, activeView } from '../lib/store.js'
  import { versus, perfil } from '../lib/versus.js'
  import Avatar from './Avatar.svelte'
  import TemaPicker from './TemaPicker.svelte'
  import { Palette } from 'lucide-svelte'

  let temasAberto = false

  $: outro = $versus.membros.find(m => m.id !== $versus.euId)
  $: duelo = $versus.status === 'online' && outro

</script>

<header class="topbar">
  <button class="marca" on:click={() => activeView.set('home')} aria-label="Início">
    <img src="/favicon.png" alt="" class="logo" />
  </button>

  <div class="lista">
    <span class="rotulo">MarketMallow</span>
    <span class="nome">{$activeList?.name || 'Compra'}</span>
  </div>

  <nav class="abas" aria-label="Seções">
    <button class:ativa={$activeView === 'home'} on:click={() => activeView.set('home')}>Início</button>
    <button class:ativa={$activeView === 'calculadora'} on:click={() => activeView.set('calculadora')}>Compra</button>
  </nav>

  <button class="tema-btn" on:click={() => temasAberto = !temasAberto} aria-label="Trocar tema" aria-expanded={temasAberto}>
    <Palette size={20} strokeWidth={2.4} />
  </button>

  {#if duelo}
    <button class="duelo" on:click={() => activeView.set('home')} aria-label="Ver placar">
      <Avatar foto={outro.foto} nome={outro.nome} tamanho={30} />
      <i class="ponto" class:on={outro.online}></i>
    </button>
  {/if}
</header>

<TemaPicker bind:aberto={temasAberto} />

<style>
  .topbar {
    position: fixed; top: 0; left: 0; right: 0; z-index: 200;
    height: calc(60px + env(safe-area-inset-top, 0px));
    padding: env(safe-area-inset-top, 0px) 12px 0;
    background: var(--surface);
    border-bottom: 2px solid var(--ink);
    display: flex; align-items: center; gap: 10px;
  }
  .topbar::after {
    content: ''; position: absolute; left: 0; right: 0; bottom: -8px; height: 6px;
    background: var(--gradiente); border-bottom: 2px solid var(--ink);
  }
  .marca { background: none; border: none; padding: 0; cursor: pointer; display: flex; }
  .logo { width: 34px; height: 34px; border-radius: 9px; object-fit: cover; border: 2px solid var(--ink); }

  .lista {
    flex: 1; min-width: 0; text-align: left;
    display: flex; flex-direction: column; line-height: 1.15;
  }
  .rotulo { font-size: 10px; font-weight: 800; letter-spacing: .1em; text-transform: uppercase; color: var(--text3); }
  .nome { font-family: var(--font-display); font-weight: 800; font-size: 1rem; color: var(--ink); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

  .abas { display: none; gap: 6px; }
  .abas button {
    font-family: var(--font-display); font-weight: 800; font-size: .9rem; cursor: pointer;
    background: var(--surface); color: var(--ink); border: 2px solid var(--ink); border-radius: 10px; padding: 7px 14px;
  }
  .abas button.ativa { background: var(--luigi-lima); box-shadow: 2px 2px 0 var(--ink); }

  .tema-btn {
    width: 38px; height: 38px; flex-shrink: 0; cursor: pointer;
    background: var(--luigi-lima); color: var(--ink); border: 2px solid var(--ink); border-radius: 10px; box-shadow: 2px 2px 0 var(--ink);
    display: flex; align-items: center; justify-content: center;
  }
  .tema-btn:active { transform: translate(2px, 2px); box-shadow: none; }

  .duelo { position: relative; background: none; border: none; padding: 0; cursor: pointer; display: flex; }
  .ponto { position: absolute; right: -3px; bottom: -3px; width: 12px; height: 12px; border-radius: 50%; background: #9aa89f; border: 2px solid var(--ink); }
  .ponto.on { background: var(--luigi-escuro); }

  @media (min-width: 768px) { .abas { display: flex; } }
</style>
