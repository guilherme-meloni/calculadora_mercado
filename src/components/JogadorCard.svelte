<script>
  import { onMount } from 'svelte'
  import { Crown, MapPin } from 'lucide-svelte'
  import { formatarLocal } from '../lib/versus.js'
  import { tweened } from 'svelte/motion'
  import { cubicOut } from 'svelte/easing'
  import { formatBRL } from '../lib/utils.js'
  import Avatar from './Avatar.svelte'

  export let membro
  export let souEu = false
  export let lider = false
  export let maximo = 1

  let agora = Date.now()
  onMount(() => { const t = setInterval(() => agora = Date.now(), 20_000); return () => clearInterval(t) })
  function ha(ts) {
    const min = Math.floor((agora - ts) / 60000)
    return min < 1 ? 'agora' : min < 60 ? `há ${min} min` : `há ${Math.floor(min / 60)} h`
  }

  const valor = tweened(membro.total || 0, { duration: 450, easing: cubicOut })
  $: valor.set(membro.total || 0)
  $: pct = maximo > 0 ? Math.max(2, Math.min(100, ((membro.total || 0) / maximo) * 100)) : 2
</script>

<div class="jogador" class:lider class:offline={!membro.online}>
  <div class="topo">
    <Avatar foto={membro.foto} nome={membro.nome} tamanho={56} />
    <div class="quem">
      <div class="nome-linha">
        <span class="nome">{souEu ? 'Você' : membro.nome}</span>
        {#if souEu}<span class="tag">{membro.nome}</span>{/if}
        {#if lider}<span class="coroa"><Crown size={13} strokeWidth={2.8} /> na frente</span>{/if}
      </div>
      <span class="status"><i class="ponto" class:on={membro.online}></i>{membro.online ? 'no mercado' : 'sem sinal'} · {membro.itens} {membro.itens === 1 ? 'item' : 'itens'}</span>
    </div>
  </div>

  {#if membro.local}
    <div class="local"><MapPin size={14} strokeWidth={3} /> {formatarLocal(membro.local)} <small>{ha(membro.localTs)}</small></div>
  {/if}

  <div class="valor">{formatBRL($valor)}</div>

  <div class="trilho"><div class="barra" style="width:{pct}%"></div></div>
</div>

<style>
  .jogador {
    background: var(--surface);
    border: 2px solid var(--ink);
    border-radius: 14px;
    box-shadow: 3px 3px 0 var(--ink);
    padding: 14px;
    display: flex; flex-direction: column; gap: 10px;
    transition: box-shadow .25s, transform .25s;
  }
  .jogador.lider { box-shadow: 5px 5px 0 var(--ink); transform: translate(-1px, -1px); }
  .jogador.offline { opacity: .75; }
  .topo { display: flex; align-items: center; gap: 12px; }
  .quem { display: flex; flex-direction: column; gap: 3px; min-width: 0; flex: 1; }
  .nome-linha { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
  .nome { font-family: var(--font-display); font-weight: 800; font-size: 1.1rem; color: var(--ink); }
  .tag { font-size: 12px; font-weight: 700; color: var(--text3); }
  .coroa {
    display: inline-flex; align-items: center; gap: 4px;
    font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: .05em;
    background: var(--luigi-lima); color: var(--ink);
    border: 2px solid var(--ink); border-radius: 8px; padding: 1px 7px;
  }
  .status { font-size: 12px; font-weight: 700; color: var(--text3); display: flex; align-items: center; gap: 6px; }
  .ponto { width: 8px; height: 8px; border-radius: 50%; background: #9aa89f; border: 1.5px solid var(--ink); display: inline-block; }
  .ponto.on { background: var(--luigi-escuro); }
  .local { display: inline-flex; align-items: center; gap: 6px; align-self: flex-start; font-size: 13px; font-weight: 800; color: var(--ink); background: var(--surface2); border: 2px solid var(--ink); border-radius: 8px; padding: 3px 9px; }
  .local small { font-weight: 700; color: var(--text3); }
  .valor {
    font-family: var(--font-display); font-weight: 800;
    font-size: clamp(2rem, 9vw, 2.6rem); line-height: 1;
    font-variant-numeric: tabular-nums; color: var(--ink);
  }
  .trilho { height: 14px; border: 2px solid var(--ink); border-radius: 8px; background: var(--surface2); overflow: hidden; }
  .barra { height: 100%; background: var(--gradiente); border-right: 2px solid var(--ink); transition: width .5s cubic-bezier(.2,.8,.2,1); }
</style>
