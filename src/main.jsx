import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'
import { generateDemoTransactions } from './seedDemoData.js'

/**
 * Local, on-device replacement for the Claude Artifacts `window.storage` API.
 * Same method shapes (get/set/delete/list), backed by the browser's
 * localStorage, so the ledger component works unchanged.
 */
const PREFIX = 'pulse:'

window.storage = {
  async get(key) {
    const raw = localStorage.getItem(PREFIX + key)
    if (raw === null) throw new Error('key not found')
    return { key, value: raw, shared: false }
  },
  async set(key, value) {
    localStorage.setItem(PREFIX + key, value)
    return { key, value, shared: false }
  },
  async delete(key) {
    localStorage.removeItem(PREFIX + key)
    return { key, deleted: true, shared: false }
  },
  async list(prefix = '') {
    const keys = Object.keys(localStorage)
      .filter((k) => k.startsWith(PREFIX + prefix))
      .map((k) => k.slice(PREFIX.length))
    return { keys, prefix, shared: false }
  },
}

// Seed realistic sample data on first run only, so the dashboard is fully
// populated the moment someone opens this demo — never overwrites real data.
const TX_KEY = PREFIX + 'household-ledger-transactions-v1'
if (localStorage.getItem(TX_KEY) === null) {
  localStorage.setItem(TX_KEY, JSON.stringify(generateDemoTransactions()))
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
