<script>
  import { tick, afterUpdate, onMount } from 'svelte'
  import { X, Target, MapPin, Megaphone, Sticker, Send, Plus, Pencil, Trash2 } from 'lucide-svelte'
  import { versus, juntos, feed, salaPainel, naoLidas, enviarFeed, definirMeta, formatarLocal } from '../lib/versus.js'
  import { colecao, carregarColecao, salvarFigurinha, removerFigurinha, criarFigurinha, idDaImagem } from '../lib/figurinhas.js'
  import { toast } from '../lib/store.js'
  import { formatBRL } from '../lib/utils.js'
  import Avatar from './Avatar.svelte'

  const FRASES = ['Cadê você?', 'Já peguei', 'Vou pro caixa', 'Tá caro!', 'Me espera aí', 'Achei!']
  const METAS = [100, 200, 300, 500]
  const CHAVE_CORREDORES = 'mercado_corredores'

  let texto = ''
  let ferramenta = null          // null | 'meta' | 'corredor'
  let bandeja = false
  let editandoBandeja = false
  let metaTexto = ''
  let corredorTexto = ''
  let corredores = lerCorredores()
  let listaEl
  let inputFigurinha
  let procurando = false
  let erroFigurinha = ''

  $: aberto = $salaPainel.aberto
  let abertoAntes = false
  $: if (aberto !== abertoAntes) {
    abertoAntes = aberto
    if (aberto) { ferramenta = $salaPainel.ferramenta; naoLidas.set(0) }
  }
  $: if ($versus.status === 'fora' && aberto) fechar()
  $: euId = $versus.euId
  $: membros = $versus.membros
  $: meuMembro = membros.find(m => m.id === euId)
  $: outro = membros.find(m => m.id !== euId)
  $: idsSalvos = new Set($colecao.map(f => f.id))

  onMount(carregarColecao)

  function lerCorredores() {
    try { return JSON.parse(localStorage.getItem(CHAVE_CORREDORES)) || [] } catch { return [] }
  }
  function gravarCorredores() {
    try { localStorage.setItem(CHAVE_CORREDORES, JSON.stringify(corredores)) } catch { /* ignora */ }
  }

  function fechar() { salaPainel.set({ aberto: false, ferramenta: null }); bandeja = false }
  function alternar(nome) { ferramenta = ferramenta === nome ? null : nome; bandeja = false }

  function enviarTexto(t = texto) {
    const v = t.trim()
    if (!v) return
    enviarFeed({ tipo: 'texto', texto: v })
    if (t === texto) texto = ''
  }

  function enviarCorredor(valor) {
    const v = (valor ?? corredorTexto).trim().slice(0, 40)
    if (!v) return
    enviarFeed({ tipo: 'corredor', texto: v })
    corredores = [v, ...corredores.filter(c => c.toLowerCase() !== v.toLowerCase())].slice(0, 12)
    gravarCorredores()
    corredorTexto = ''
    ferramenta = null
  }
  function apagarCorredor(c) {
    corredores = corredores.filter(x => x !== c)
    gravarCorredores()
  }

  function procurar() {
    if (procurando) return
    procurando = true
    enviarFeed({ tipo: 'procura' })
    setTimeout(() => procurando = false, 4000)
  }

  function aplicarMeta(v) {
    const n = Number(String(v).replace(/\./g, '').replace(',', '.'))
    if (!Number.isFinite(n) || n <= 0) return
    definirMeta(n)
    metaTexto = ''
    ferramenta = null
  }

  async function aoEscolherImagem(e) {
    const arq = e.target.files?.[0]
    e.target.value = ''
    if (!arq) return
    try {
      erroFigurinha = ''
      const img = await criarFigurinha(arq)
      await salvarFigurinha(img)
    } catch {
      erroFigurinha = 'Não consegui usar essa imagem'
    }
  }

  function enviarFigurinha(f) {
    enviarFeed({ tipo: 'figurinha', img: f.img })
    bandeja = false
  }

  async function guardar(item) {
    await salvarFigurinha(item.img)
    toast.set({ texto: 'Figurinha salva na sua coleção', ts: Date.now() })
  }

  function hora(ts) {
    return new Date(ts).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
  }

  // rola pro fim quando chega algo
  let ultimoTam = 0
  afterUpdate(async () => {
    if (aberto && listaEl && $feed.length !== ultimoTam) {
      ultimoTam = $feed.length
      await tick()
      listaEl.scrollTo({ top: listaEl.scrollHeight, behavior: 'smooth' })
    }
  })
  $: if (aberto) tick().then(() => listaEl?.scrollTo({ top: listaEl.scrollHeight }))
</script>

<svelte:window on:keydown={e => e.key === 'Escape' && aberto && fechar()} />

{#if aberto}
  <div class="fundo" on:click={fechar}></div>

  <section class="painel" role="dialog" aria-label="Sala">
    <header class="topo">
      <div class="pessoas">
        {#if meuMembro}<Avatar foto={meuMembro.foto} nome={meuMembro.nome} tamanho={34} />{/if}
        {#if outro}<Avatar foto={outro.foto} nome={outro.nome} tamanho={34} />{/if}
        <div class="titulo">
          <strong>Sala {$versus.codigo}</strong>
          <span>{outro ? (outro.online ? `${outro.nome} está online` : `${outro.nome} sem sinal`) : 'Aguardando a outra pessoa'}</span>
        </div>
      </div>
      <button class="x" on:click={fechar} aria-label="Fechar"><X size={18} strokeWidth={3} /></button>
    </header>

    <div class="ferramentas">
      <button class:on={ferramenta === 'meta'} on:click={() => alternar('meta')}><Target size={16} strokeWidth={2.6} /> Meta</button>
      <button class:on={ferramenta === 'corredor'} on:click={() => alternar('corredor')}><MapPin size={16} strokeWidth={2.6} /> Corredor</button>
      <button class="procura" class:espera={procurando} on:click={procurar} disabled={procurando || !outro}>
        <Megaphone size={16} strokeWidth={2.6} /> {procurando ? 'Chamando…' : 'Me procura!'}
      </button>
    </div>

    {#if ferramenta === 'meta'}
      <div class="gaveta">
        <p class="gaveta-titulo">Meta de gasto juntos {#if $versus.meta}<b>· atual {formatBRL($versus.meta)}</b>{/if}</p>
        <div class="chips">
          {#each METAS as m}
            <button class="chip" class:ativo={$versus.meta === m} on:click={() => aplicarMeta(m)}>R$ {m}</button>
          {/each}
        </div>
        <div class="linha-input">
          <input type="text" inputmode="decimal" placeholder="Outro valor, ex: 350" bind:value={metaTexto} on:keydown={e => e.key === 'Enter' && aplicarMeta(metaTexto)} />
          <button class="ok" on:click={() => aplicarMeta(metaTexto)}>Definir</button>
        </div>
        {#if $versus.meta}
          <button class="link" on:click={() => { definirMeta(null); ferramenta = null }}>Remover meta</button>
        {/if}
      </div>
    {:else if ferramenta === 'corredor'}
      <div class="gaveta">
        <p class="gaveta-titulo">Onde você está?</p>
        <div class="linha-input">
          <input type="text" maxlength="40" placeholder="ex: Corredor 7 – massas" bind:value={corredorTexto} on:keydown={e => e.key === 'Enter' && enviarCorredor()} />
          <button class="ok" on:click={() => enviarCorredor()}>Avisar</button>
        </div>
        {#if corredores.length}
          <div class="chips">
            {#each corredores as c (c)}
              <span class="chip-x">
                <button class="chip" on:click={() => enviarCorredor(c)}>{formatarLocal(c)}</button>
                <button class="apagar" on:click={() => apagarCorredor(c)} aria-label="Apagar {c}"><X size={11} strokeWidth={4} /></button>
              </span>
            {/each}
          </div>
        {/if}
      </div>
    {/if}

    <div class="feed" bind:this={listaEl}>
      {#each $feed as i (i.id)}
        {@const meu = i.de === euId}
        {#if i.tipo === 'corredor'}
          <div class="aviso"><MapPin size={14} strokeWidth={3} /> <b>{meu ? 'Você' : i.nome}</b> · {formatarLocal(i.texto)} <small>{hora(i.ts)}</small></div>
        {:else if i.tipo === 'procura'}
          <div class="aviso forte"><Megaphone size={14} strokeWidth={3} /> <b>{meu ? 'Você chamou' : `${i.nome} está te procurando!`}</b> <small>{hora(i.ts)}</small></div>
        {:else if i.tipo === 'figurinha'}
          <div class="linha" class:meu>
            <div class="fig">
              <img src={i.img} alt="Figurinha de {i.nome}" />
              <div class="meta-fig">
                {#if !meu && !idsSalvos.has(idDaImagem(i.img))}
                  <button class="salvar" on:click={() => guardar(i)}><Plus size={12} strokeWidth={4} /> Salvar</button>
                {/if}
                <small>{hora(i.ts)}</small>
              </div>
            </div>
          </div>
        {:else}
          <div class="linha" class:meu>
            <div class="balao">
              {#if !meu}<span class="quem">{i.nome}</span>{/if}
              <span class="txt">{i.texto}</span>
              <small>{hora(i.ts)}</small>
            </div>
          </div>
        {/if}
      {:else}
        <p class="vazio">Ninguém falou nada ainda. Manda uma figurinha!</p>
      {/each}
    </div>

    {#if bandeja}
      <div class="bandeja">
        <div class="bandeja-topo">
          <strong>Minhas figurinhas</strong>
          {#if $colecao.length}
            <button class="link" on:click={() => editandoBandeja = !editandoBandeja}><Pencil size={13} strokeWidth={3} /> {editandoBandeja ? 'Pronto' : 'Editar'}</button>
          {/if}
        </div>
        {#if erroFigurinha}<p class="erro">{erroFigurinha}</p>{/if}
        <div class="grade">
          <button class="novo" on:click={() => inputFigurinha.click()} aria-label="Criar figurinha de uma foto"><Plus size={26} strokeWidth={3} /><span>Nova</span></button>
          {#each $colecao as f (f.id)}
            <div class="fig-mini">
              <button on:click={() => (editandoBandeja ? null : enviarFigurinha(f))} aria-label="Enviar figurinha"><img src={f.img} alt="" /></button>
              {#if editandoBandeja}
                <button class="del" on:click={() => removerFigurinha(f.id)} aria-label="Apagar figurinha"><Trash2 size={12} strokeWidth={3} /></button>
              {/if}
            </div>
          {/each}
        </div>
        <input bind:this={inputFigurinha} type="file" accept="image/*" class="oculto" on:change={aoEscolherImagem} />
      </div>
    {/if}

    <div class="frases">
      {#each FRASES as f}
        <button on:click={() => enviarTexto(f)}>{f}</button>
      {/each}
    </div>

    <div class="entrada">
      <button class="fig-btn" class:on={bandeja} on:click={() => { bandeja = !bandeja; ferramenta = null }} aria-label="Figurinhas"><Sticker size={22} strokeWidth={2.4} /></button>
      <input
        type="text" maxlength="300" placeholder="Mensagem" bind:value={texto}
        on:keydown={e => e.key === 'Enter' && enviarTexto()} autocomplete="off"
      />
      <button class="enviar" on:click={() => enviarTexto()} disabled={!texto.trim()} aria-label="Enviar"><Send size={20} strokeWidth={2.6} /></button>
    </div>
  </section>
{/if}

<style>
  .fundo { position: fixed; inset: 0; z-index: 320; background: rgba(20, 20, 20, .4); }
  .painel {
    position: fixed; z-index: 330; left: 0; right: 0; bottom: 0;
    height: min(88dvh, 720px);
    background: var(--bg); border: 2px solid var(--ink); border-bottom: none; border-radius: 18px 18px 0 0;
    box-shadow: 0 -4px 0 var(--ink);
    display: flex; flex-direction: column; overflow: hidden;
    animation: subir .28s cubic-bezier(.2, .9, .3, 1.05);
  }
  @keyframes subir { from { transform: translateY(40px); opacity: 0; } to { transform: none; opacity: 1; } }
  @media (min-width: 768px) {
    .painel { left: auto; right: 20px; bottom: 20px; width: 400px; height: min(76dvh, 680px); border: 2px solid var(--ink); border-radius: 16px; box-shadow: 4px 4px 0 var(--ink); }
  }

  .topo { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 10px 12px; background: var(--surface); border-bottom: 2px solid var(--ink); }
  .pessoas { display: flex; align-items: center; gap: 6px; min-width: 0; }
  .titulo { display: flex; flex-direction: column; margin-left: 6px; line-height: 1.2; }
  .titulo strong { font-family: var(--font-display); font-weight: 800; color: var(--ink); }
  .titulo span { font-size: 12px; font-weight: 700; color: var(--text3); }
  .x { width: 34px; height: 34px; flex-shrink: 0; cursor: pointer; background: var(--surface); color: var(--ink); border: 2px solid var(--ink); border-radius: 9px; display: flex; align-items: center; justify-content: center; }

  .ferramentas { display: flex; gap: 8px; padding: 10px 12px 6px; }
  .ferramentas button {
    flex: 1; display: inline-flex; align-items: center; justify-content: center; gap: 6px; cursor: pointer;
    font-family: var(--font-display); font-weight: 800; font-size: .85rem; color: var(--ink);
    background: var(--surface); border: 2px solid var(--ink); border-radius: 10px; padding: 9px 6px;
  }
  .ferramentas button.on { background: var(--luigi-lima); box-shadow: 2px 2px 0 var(--ink); }
  .ferramentas .procura { background: var(--accent); color: var(--on-accent); }
  .ferramentas .procura.espera { opacity: .6; }
  .ferramentas button:disabled { opacity: .5; cursor: default; }
  .ferramentas button:active:not(:disabled) { transform: scale(.95); }

  .gaveta { margin: 4px 12px 6px; padding: 12px; background: var(--surface); border: 2px solid var(--ink); border-radius: 12px; display: flex; flex-direction: column; gap: 10px; animation: popIn .2s ease; }
  .gaveta-titulo { margin: 0; font-weight: 800; color: var(--ink); font-size: 14px; }
  .gaveta-titulo b { font-weight: 700; color: var(--text3); }
  .chips { display: flex; flex-wrap: wrap; gap: 8px; }
  .chip { cursor: pointer; font-family: inherit; font-weight: 800; font-size: 13px; color: var(--ink); background: var(--surface2); border: 2px solid var(--ink); border-radius: 8px; padding: 6px 10px; }
  .chip.ativo { background: var(--luigi-lima); }
  .chip:active { transform: scale(.95); }
  .chip-x { display: inline-flex; align-items: center; }
  .chip-x .chip { border-top-right-radius: 0; border-bottom-right-radius: 0; border-right: none; }
  .apagar { align-self: stretch; width: 24px; cursor: pointer; background: var(--surface2); color: var(--ink); border: 2px solid var(--ink); border-radius: 0 8px 8px 0; display: flex; align-items: center; justify-content: center; }
  .linha-input { display: flex; gap: 8px; }
  .linha-input input { flex: 1; min-width: 0; }
  .ok { cursor: pointer; font-family: var(--font-display); font-weight: 800; color: var(--on-accent); background: var(--accent); border: 2px solid var(--ink); border-radius: 10px; padding: 0 14px; box-shadow: 2px 2px 0 var(--ink); }
  .ok:active { transform: translate(2px, 2px); box-shadow: none; }
  .link { align-self: flex-start; background: none; border: none; padding: 0; cursor: pointer; font-family: inherit; font-weight: 800; font-size: 12px; color: var(--text2); text-decoration: underline; display: inline-flex; gap: 4px; align-items: center; }

  input[type="text"] {
    background: var(--surface); border: 2px solid var(--ink); border-radius: 10px; padding: 0 12px; height: 42px;
    font-family: inherit; font-size: 16px; font-weight: 700; color: var(--ink); outline: none;
  }
  input[type="text"]:focus { box-shadow: 2px 2px 0 var(--ink); }

  .feed { flex: 1; overflow-y: auto; padding: 10px 12px; display: flex; flex-direction: column; gap: 8px; }
  .vazio { margin: auto; text-align: center; font-weight: 700; color: var(--text3); font-size: 14px; }
  .linha { display: flex; }
  .linha.meu { justify-content: flex-end; }
  .balao {
    max-width: 78%; display: flex; flex-direction: column; gap: 2px; padding: 8px 12px;
    background: var(--surface); color: var(--ink); border: 2px solid var(--ink); border-radius: 14px 14px 14px 4px;
    animation: msgPop .32s cubic-bezier(.2, 1.4, .4, 1); transform-origin: bottom left;
  }
  .linha.meu .balao { background: var(--accent); color: var(--on-accent); border-radius: 14px 14px 4px 14px; transform-origin: bottom right; }
  .quem { font-size: 11px; font-weight: 800; opacity: .7; }
  .txt { font-weight: 700; font-size: 15px; line-height: 1.3; overflow-wrap: anywhere; }
  .balao small, .meta-fig small, .aviso small { font-size: 10px; font-weight: 700; opacity: .65; align-self: flex-end; }

  .fig { display: flex; flex-direction: column; gap: 3px; animation: figPop .55s cubic-bezier(.2, 1.5, .4, 1); }
  .linha.meu .fig { align-items: flex-end; transform-origin: bottom right; }
  .fig img { width: auto; height: auto; max-width: 150px; max-height: 150px; border-radius: 18px; background: #fff; border: 2px solid var(--ink); box-shadow: 2px 2px 0 var(--ink); display: block; }
  .meta-fig { display: flex; align-items: center; gap: 8px; }
  .salvar { display: inline-flex; align-items: center; gap: 3px; cursor: pointer; font-family: inherit; font-weight: 800; font-size: 11px; color: var(--ink); background: var(--luigi-lima); border: 2px solid var(--ink); border-radius: 7px; padding: 2px 7px; }

  .aviso { align-self: center; display: inline-flex; align-items: center; gap: 6px; font-size: 12px; font-weight: 700; color: var(--ink); background: var(--surface); border: 2px solid var(--ink); border-radius: 999px; padding: 4px 12px; animation: msgPop .3s ease; }
  .aviso.forte { background: var(--luigi-lima); animation: pulsar 1s ease 2; }

  @keyframes msgPop { from { transform: scale(.6); opacity: 0; } to { transform: none; opacity: 1; } }
  @keyframes figPop { 0% { transform: scale(.2) rotate(-14deg); opacity: 0; } 70% { transform: scale(1.08) rotate(3deg); opacity: 1; } 100% { transform: none; } }
  @keyframes pulsar { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.08); } }

  .bandeja { margin: 0 12px 6px; padding: 10px; background: var(--surface); border: 2px solid var(--ink); border-radius: 12px; animation: popIn .2s ease; max-height: 210px; overflow-y: auto; }
  .bandeja-topo { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; color: var(--ink); font-size: 14px; }
  .erro { margin: 0 0 6px; font-size: 12px; font-weight: 800; color: var(--red); }
  .grade { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
  .novo { aspect-ratio: 1; cursor: pointer; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; font-family: inherit; font-weight: 800; font-size: 11px; color: var(--ink); background: var(--surface2); border: 2px dashed var(--ink); border-radius: 12px; }
  .fig-mini { position: relative; aspect-ratio: 1; }
  .fig-mini > button:first-child { width: 100%; height: 100%; padding: 0; cursor: pointer; background: #fff; border: 2px solid var(--ink); border-radius: 12px; overflow: hidden; display: flex; align-items: center; justify-content: center; }
  .fig-mini img { width: 100%; height: 100%; object-fit: contain; display: block; }
  .fig-mini > button:first-child:active { transform: scale(.92); }
  .del { position: absolute; top: -6px; right: -6px; width: 22px; height: 22px; cursor: pointer; background: var(--red); color: #fff; border: 2px solid var(--ink); border-radius: 7px; display: flex; align-items: center; justify-content: center; }
  .oculto { display: none; }

  .frases { display: flex; gap: 6px; overflow-x: auto; padding: 4px 12px 6px; }
  .frases button { flex-shrink: 0; cursor: pointer; font-family: inherit; font-weight: 800; font-size: 12px; color: var(--ink); background: var(--surface); border: 2px solid var(--ink); border-radius: 999px; padding: 5px 11px; }
  .frases button:active { background: var(--luigi-lima); }

  .entrada { display: flex; gap: 8px; align-items: center; padding: 6px 12px calc(12px + env(safe-area-inset-bottom, 0px)); background: var(--surface); border-top: 2px solid var(--ink); }
  .entrada input { flex: 1; min-width: 0; background: var(--surface2); }
  .fig-btn, .enviar { width: 42px; height: 42px; flex-shrink: 0; cursor: pointer; border: 2px solid var(--ink); border-radius: 10px; display: flex; align-items: center; justify-content: center; color: var(--ink); background: var(--surface); }
  .fig-btn.on { background: var(--luigi-lima); }
  .enviar { background: var(--accent); color: var(--on-accent); box-shadow: 2px 2px 0 var(--ink); }
  .enviar:disabled { opacity: .45; box-shadow: none; }
  .enviar:active:not(:disabled) { transform: translate(2px, 2px); box-shadow: none; }
</style>
