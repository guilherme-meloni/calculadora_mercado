import './lib/tailwind.css'
import './lib/design-system.css'
import App from './App.svelte'
import { iniciarTema } from './lib/temas.js'

iniciarTema()

const app = new App({
  target: document.getElementById('app')
})

export default app
