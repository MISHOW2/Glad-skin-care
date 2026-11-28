import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { ApiDataProvider } from './context/ApiDataContext'
import { CartProvider } from './context/CartContext'
import './styles/variables.css'
import './styles/global.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <ApiDataProvider>
        <CartProvider>
          <App />
        </CartProvider>
      </ApiDataProvider>
    </BrowserRouter>
  </StrictMode>
)
