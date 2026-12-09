<script>
  import { onMount } from 'svelte'
  import { appStore, items, bottomSheetOpen, activeView, toast } from './lib/store.js'
  import { iniciarVersus, convite, versus, previa } from './lib/versus.js'
  import { tremer } from './lib/avisos.js'
  import SalaChat from './components/SalaChat.svelte'
  import SalaBotao from './components/SalaBotao.svelte'
  import TopBar from './components/TopBar.svelte'
  import BottomSheet from './components/BottomSheet.svelte'
  import BottomNav from './components/BottomNav.svelte'
  import Compra from './components/Compra.svelte'
  import Sidebar from './components/Sidebar.svelte'
  import Modal from './components/Modal.svelte'
  import Home from './components/Home.svelte'

  let modalConfig = null
  let toastTexto = null
  let toastTimer

  $: if ($toast) {
    toastTexto = $toast.texto
    clearTimeout(toastTimer)
    toastTimer = setTimeout(() => toastTexto = null, 3200)
  }
  $: if ($previa) toast.set({ texto: $previa.texto, ts: $previa.ts })

  let tremendo = false
  let ultimoTremer = 0
  $: if ($tremer !== ultimoTremer) {
    ultimoTremer = $tremer
    tremendo = true
    setTimeout(() => tremendo = false, 650)
  }
  $: if ($versus.aviso) toast.set({ texto: $versus.aviso.texto, ts: $versus.aviso.ts })

  function showModal(config) {
    return new Promise((resolve) => {
      modalConfig = {
        ...config,
        confirm: (val) => {
          modalConfig = null;
          resolve(val || true);
        },
        cancel: () => {
          modalConfig = null;
          resolve(false);
        }
      };
    });
  }

  onMount(() => {
    window.customConfirm = (msg) => showModal({ title: 'Confirmação', message: msg, type: 'confirm' });
    window.customPrompt = (msg) => showModal({ title: 'Novo Item', message: msg, type: 'prompt' });
    window.customEditItem = (item) => showModal({ 
      title: 'Editar Item', 
      type: 'edit-item', 
      value: { 
        nome: item.nome, 
        preco: item.preco.toString().replace('.', ','),
        cat: item.cat || '🛒'
      } 
    });

    const openImport = async () => {
      const text = await showModal({ 
        title: 'Importar Lista', 
        message: 'Cole abaixo o texto gerado pela IA ou sua lista manual.',
        type: 'import' 
      });
      if (text) appStore.importItems(text);
    };

    window.addEventListener('open-import', openImport);
    return () => window.removeEventListener('open-import', openImport);
  });

  async function handleShortcuts() {
    const params = new URLSearchParams(window.location.search);
    const action = params.get('action');

    if (action === 'new-product') {
      setTimeout(() => {
        document.getElementById('inp-nome')?.focus();
      }, 500);
    }
    
    if (action) window.history.replaceState({}, '', '/');
  }

  onMount(() => {
    handleShortcuts()
    iniciarVersus()

    // link/QR da sala: /?sala=ABCDE
    const sala = new URLSearchParams(window.location.search).get('sala')
    if (sala) {
      convite.set(sala.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5))
      activeView.set('home')
      window.history.replaceState({}, '', '/')
    }
  })
</script>

<div class="app-container" class:tremendo>
  <TopBar />

  <div class="layout-wrapper">
    <!-- Sidebar: Desktop only -->
    <aside class="sidebar-aside glass glass-heavy">
      <Sidebar />
    </aside>

    <!-- Main Content -->
    <main class="main-view">
      {#if $activeView === 'home'}
        <Home />
      {:else}
        <Compra />
      {/if}
      <div class="footer-spacer" aria-hidden="true"></div>
    </main>
  </div>

  {#if !$bottomSheetOpen}
    <BottomNav />
  {/if}
  <BottomSheet />
  <SalaBotao />
  <SalaChat />

  {#if toastTexto}
    <div class="toast" role="status">{toastTexto}</div>
  {/if}

  {#if modalConfig}
    <Modal 
      {...modalConfig} 
      on:confirm={(e) => modalConfig.confirm(e.detail)} 
      on:cancel={modalConfig.cancel} 
    />
  {/if}
</div>

<style>
  .app-container {
    min-height: 100dvh;
    padding-top: calc(82px + env(safe-area-inset-top, 0px));
  }

  .layout-wrapper {
    display: block;
    padding: 0 12px;
  }

  .sidebar-aside {
    display: none;
  }

  .main-view {
    display: flex;
    flex-direction: column;
    gap: 12px;
    width: 100%;
  }

  .tremendo { animation: tremeTela .6s ease; }
  @keyframes tremeTela { 0%,100% { transform: translateX(0); } 10% { transform: translateX(-9px); } 30% { transform: translateX(9px); } 50% { transform: translateX(-7px); } 70% { transform: translateX(6px); } 90% { transform: translateX(-3px); } }

  .toast {
    position: fixed; left: 50%; transform: translateX(-50%); z-index: 500;
    bottom: calc(100px + env(safe-area-inset-bottom, 0px));
    max-width: 88%; text-align: center;
    background: var(--ink); color: var(--luigi-bege);
    border: 2px solid var(--ink); border-radius: 10px; box-shadow: 3px 3px 0 var(--luigi-verde);
    padding: 10px 16px; font-weight: 800; font-size: 14px;
    animation: popIn .25s ease;
  }
  @media (min-width: 768px) { .toast { bottom: 24px; } }

  .footer-spacer {
    height: 90px;
  }

  /* Desktop Layout */
  @media (min-width: 768px) {
    .layout-wrapper {
      display: grid;
      grid-template-columns: 280px 1fr;
      gap: 32px;
      max-width: 1100px;
      margin: 0 auto;
      padding: 0 32px;
      align-items: start;
    }

    .sidebar-aside {
      display: block;
      border-radius: var(--radius-lg);
      padding: 24px;
      position: sticky;
      top: calc(96px + env(safe-area-inset-top, 0px));
      height: fit-content;
      max-height: calc(100dvh - 140px);
      overflow-y: auto;
      scrollbar-width: none;
    }
    .sidebar-aside::-webkit-scrollbar { display: none; }
  }
</style>
