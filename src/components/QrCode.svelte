<script>
  import QRCode from 'qrcode'
  export let texto = ''
  export let tamanho = 200
  let svg = ''
  $: if (texto) {
    QRCode.toString(texto, { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#111111', light: '#FFFFFF' } })
      .then(s => svg = s)
      .catch(() => svg = '')
  }
</script>

<div class="qr" style="width:{tamanho}px;height:{tamanho}px" aria-label="QR code para entrar na sala">
  {@html svg}
</div>

<style>
  .qr { border: 2px solid var(--ink); border-radius: 12px; overflow: hidden; background: var(--surface); }
  .qr :global(svg) { width: 100%; height: 100%; display: block; }
</style>
