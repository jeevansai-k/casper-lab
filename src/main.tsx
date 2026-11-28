import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { CasperProvider } from './casper'
import './styles.css'

const fast = new URLSearchParams(window.location.search).has('fast')

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <CasperProvider greeting="Hi there! Click me, drag me, or hover the cards below." fast={fast}>
      <App fast={fast} />
    </CasperProvider>
  </StrictMode>
)
