<script>
  import { onMount } from 'svelte'
  import { Copy, Share2, LogOut, ShoppingCart, ArrowRight } from 'lucide-svelte'
  import { totalAtual, activeView, activeList } from '../lib/store.js'
  import { formatBRL } from '../lib/utils.js'
  import { listarProdutos, buscarMediaMensal } from '../lib/productApi.js'
  import { versus, listas, perfil, convite, criarSala, entrarNaSala, sairDaSala, linkDaSala } from '../lib/versus.js'
  import PriceChart from './PriceChart.svelte'
  import PerfilEditor from './PerfilEditor.svelte'
  import JogadorCard from './JogadorCard.svelte'
  import CarrinhoAlheio from './CarrinhoAlheio.svelte'

  let codigoDigitado = ''
  let faltaNome = false
  let copiado = false
  let editor

  $: status = $versus.status
  $: membros = $versus.membros
  $: dentro = status === 'online' || (status === 'conectando' && $versus.codigo)
  $: eu = membros.find(m => m.id === $versus.euId)
  $: outro = membros.find(m => m.id !== $versus.euId)
  $: maximo = Math.max(...membros.map(m => m.total || 0), 1)
  $: diff = eu && outro ? (eu.total || 0) - (outro.total || 0) : 0
  $: link = $versus.codigo ? linkDaSala($versus.codigo) : ''

  // convite por link/QR (?sala=CODIGO)
  $: if ($convite && status === 'fora') {
    if ($perfil.nome.trim()) {
      entrarNaSala($convite)
      convite.set(null)
    } else {
      codigoDigitado = $convite
    }
  }

  function exigirNome() {
    if ($perfil.nome.trim()) return true
    faltaNome = true
    setTimeout(() => faltaNome = false, 600)
    editor?.focarNome()
    return false
  }

  function criar() { if (exigirNome()) criarSala() }
  function entrar() {
    if (codigoDigitado.trim().length < 5) return
    if (exigirNome()) { entrarNaSala(codigoDigitado); convite.set(null) }
  }

  async function copiar() {
    try {
      await navigator.clipboard.writeText($versus.codigo)
      copiado = true
      setTimeout(() => copiado = false, 1800)
    } catch { /* clipboard indisponível */ }
  }
  async function compartilhar() {
    if (navigator.share) {
      try { await navigator.share({ title: 'Duelo no mercado', text: `Entra na minha sala do MarketMallow! Código: ${$versus.codigo}`, url: link }) } catch { /* cancelou */ }
    } else copiar()
  }

  async function sair() {
    if (await window.customConfirm('Sair da sala? O placar para de atualizar.')) sairDaSala()
  }

  // destaque de preço (mantido da versão anterior)
  let destaqueProduto = null
  let destaqueHistorico = []
  onMount(async () => {
    const { dados: produtos } = await listarProdutos(1, 50)
    const comHistorico = produtos.find(p => p.qtd_registros > 1)
    if (comHistorico) {
      destaqueProduto = comHistorico
      destaqueHistorico = await buscarMediaMensal(comHistorico.codigo_barras)
    }
  })
</script>

<div class="home">
  <!-- ===== DUELO ===== -->
  {#if dentro && membros.length >= 2 && eu && outro}
    <section class="secao">
      <header class="secao-topo">
        <h2>Duelo no mercado</h2>
        <button class="sair" on:click={sair} aria-label="Sair da sala"><LogOut size={15} strokeWidth={2.6} /> Sair · {$versus.codigo}</button>
      </header>

      <JogadorCard membro={eu} souEu lider={diff > 0} {maximo} />
      <JogadorCard membro={outro} lider={diff < 0} {maximo} />
      <CarrinhoAlheio nome={outro.nome} lista={$listas[outro.id]} />

      <p class="diferenca">
        {#if Math.abs(diff) < 0.005}
          Empatados.
        {:else if diff > 0}
          Você está <b>{formatBRL(diff)}</b> na frente.
        {:else}
          {outro.nome} está <b>{formatBRL(-diff)}</b> na frente.
        {/if}
      </p>
      <p class="privado">{outro.nome} também vê o que está no seu carrinho enquanto vocês estão na sala.</p>
    </section>

  {:else if dentro}
    <section class="secao">
      <header class="secao-topo">
        <h2>Sala {$versus.codigo}</h2>
        <button class="sair" on:click={sair} aria-label="Sair da sala"><LogOut size={15} strokeWidth={2.6} /> Sair</button>
      </header>

      <div class="bloco espera">
        <p class="espera-txt">{status === 'conectando' ? 'Reconectando…' : 'Aguardando a outra pessoa entrar.'}</p>
        <div class="codigo">{$versus.codigo}</div>
        <p class="dica">Digite este código na tela inicial da outra pessoa.</p>
        <div class="acoes">
          <button class="btn-bloco claro" on:click={copiar}><Copy size={16} strokeWidth={2.6} /> {copiado ? 'Copiado!' : 'Copiar código'}</button>
          <button class="btn-bloco" on:click={compartilhar}><Share2 size={16} strokeWidth={2.6} /> Enviar</button>
        </div>
      </div>
    </section>

  {:else}
    <section class="secao">
      <header class="secao-topo"><h2>Duelo no mercado</h2></header>
      <div class="bloco conectar">
        <p class="explica">Cada um com seu carrinho. Quem estiver com o maior total aparece na frente, ao vivo, e vocês veem o total dos dois juntos.</p>

        <PerfilEditor bind:this={editor} aviso={faltaNome} />

        {#if $versus.erro}<p class="erro">{$versus.erro}</p>{/if}

        <button class="btn-bloco grande" on:click={criar} disabled={status === 'conectando'}>
          {status === 'conectando' ? 'Conectando…' : 'Criar sala'}
        </button>

        <div class="ou"><span>ou entre com um código</span></div>

        <div class="entrar">
          <input
            type="text"
            maxlength="5"
            placeholder="K7M4P"
            bind:value={codigoDigitado}
            on:input={() => codigoDigitado = codigoDigitado.toUpperCase().replace(/[^A-Z0-9]/g, '')}
            on:keydown={e => e.key === 'Enter' && entrar()}
            autocomplete="off" autocapitalize="characters" spellcheck="false"
            aria-label="Código da sala"
          />
          <button class="btn-bloco lima" on:click={entrar} disabled={codigoDigitado.length < 5 || status === 'conectando'}>Entrar</button>
        </div>
      </div>
    </section>
  {/if}

  <!-- ===== SUA COMPRA ===== -->
  <button class="bloco compra" on:click={() => activeView.set('calculadora')}>
    <div class="compra-txt">
      <span class="rotulo">{$activeList?.name || 'Sua compra'}</span>
      <span class="total">{formatBRL($totalAtual.total)}</span>
      <span class="itens">{$totalAtual.itens} {$totalAtual.itens === 1 ? 'item' : 'itens'} no carrinho</span>
    </div>
    <span class="ir"><ShoppingCart size={18} strokeWidth={2.6} /> Abrir <ArrowRight size={16} strokeWidth={2.8} /></span>
  </button>

  {#if destaqueProduto}
    <div class="bloco destaque">
      <p class="rotulo">Preço de {destaqueProduto.nome}</p>
      <PriceChart dados={destaqueHistorico} />
    </div>
  {/if}
</div>

<style>
  .home { display: flex; flex-direction: column; gap: 18px; padding-bottom: 16px; }
  .secao { display: flex; flex-direction: column; gap: 12px; }
  .secao-topo { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  h2 { font-size: 1.3rem; }

  .sair {
    display: inline-flex; align-items: center; gap: 6px;
    font-family: inherit; font-weight: 800; font-size: 12px; letter-spacing: .04em; text-transform: uppercase;
    color: var(--ink); background: var(--surface); border: 2px solid var(--ink); border-radius: 8px;
    padding: 6px 10px; cursor: pointer;
  }
  .sair:active { background: var(--surface2); }

  .bloco { padding: 16px; }
  .conectar { display: flex; flex-direction: column; gap: 14px; }
  .explica { font-size: 14px; font-weight: 600; color: var(--text2); margin: 0; line-height: 1.4; }
  .erro { margin: 0; font-size: 13px; font-weight: 800; color: var(--red); }
  .grande { width: 100%; padding: 14px; font-size: 1.05rem; }
  button:disabled { opacity: .55; pointer-events: none; }

  .ou { display: flex; align-items: center; gap: 10px; }
  .ou::before, .ou::after { content: ''; flex: 1; height: 2px; background: var(--border); }
  .ou span { font-size: 11px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; color: var(--text3); }

  .entrar { display: flex; gap: 10px; }
  .entrar input {
    flex: 1; min-width: 0;
    background: var(--surface2); border: 2px solid var(--ink); border-radius: 10px;
    padding: 12px; text-align: center;
    font-family: var(--font-display); font-weight: 800; font-size: 1.3rem; letter-spacing: .25em; color: var(--ink);
    outline: none; text-transform: uppercase;
  }
  .entrar input:focus { background: var(--surface); box-shadow: 2px 2px 0 var(--ink); }
  .entrar input::placeholder { letter-spacing: .25em; opacity: .35; }

  .espera { display: flex; flex-direction: column; align-items: center; gap: 12px; text-align: center; }
  .espera-txt { margin: 0; font-weight: 800; color: var(--ink); }
  .codigo {
    font-family: var(--font-display); font-weight: 800; font-size: 3rem; letter-spacing: .3em;
    padding-left: .3em; color: var(--ink);
    background: var(--surface2); border: 2px dashed var(--ink); border-radius: 12px; padding: 10px 10px 10px calc(10px + .3em); width: 100%; box-sizing: border-box;
  }
  .dica { margin: 0; font-size: 13px; font-weight: 600; color: var(--text3); max-width: 28ch; }
  .acoes { display: flex; gap: 10px; width: 100%; }
  .acoes .btn-bloco { flex: 1; padding: 11px 8px; font-size: .9rem; }

  .diferenca {
    margin: 0; text-align: center; font-weight: 700; color: var(--ink);
    background: var(--luigi-lima); border: 2px solid var(--ink); border-radius: 10px; padding: 10px;
  }
  .diferenca b { font-family: var(--font-display); font-weight: 800; }

  .privado { margin: 0; text-align: center; font-size: 12px; font-weight: 700; color: var(--text3); }

  .compra {
    display: flex; align-items: center; justify-content: space-between; gap: 12px;
    text-align: left; cursor: pointer; font-family: inherit; width: 100%;
    background: var(--gradiente);
  }
  .compra:active { transform: translate(2px, 2px); box-shadow: 1px 1px 0 var(--ink); }
  .compra-txt { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
  .rotulo { font-size: 11px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; color: var(--ink); }
  .total { font-family: var(--font-display); font-weight: 800; font-size: 1.9rem; line-height: 1.05; color: var(--ink); font-variant-numeric: tabular-nums; }
  .itens { font-size: 12px; font-weight: 700; color: var(--ink); }
  .ir {
    display: inline-flex; align-items: center; gap: 6px; flex-shrink: 0;
    background: var(--ink); color: var(--luigi-bege);
    font-family: var(--font-display); font-weight: 800; font-size: .9rem;
    padding: 10px 12px; border-radius: 10px;
  }
  .destaque .rotulo { display: block; margin-bottom: 8px; }
</style>
