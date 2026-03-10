import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import axios from 'axios'
import './index.css'
import App from './App.jsx'
import { clearAdminSession } from './utils/auth'

// Inject JWT auth header into every API call.
const getAccessToken = () => localStorage.getItem('access_token')
const getRefreshToken = () => localStorage.getItem('refresh_token')

let refreshPromise = null
const refreshAccessToken = async () => {
  if (refreshPromise) return refreshPromise
  const refresh = getRefreshToken()
  if (!refresh) return null

  refreshPromise = fetch('/api/auth/token/refresh/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh }),
  })
    .then(async (r) => {
      if (!r.ok) return null
      const data = await r.json()
      if (!data?.access) return null
      localStorage.setItem('access_token', data.access)
      return data.access
    })
    .catch(() => null)
    .finally(() => {
      refreshPromise = null
    })

  return refreshPromise
}

axios.interceptors.request.use((config) => {
  const headers = config.headers || {}
  const token = getAccessToken()

  if (token && !headers.Authorization) {
    headers.Authorization = `Bearer ${token}`
  }

  config.headers = headers
  return config
})

axios.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error?.config
    if (!original || original._retry) return Promise.reject(error)
    if (error?.response?.status !== 401) return Promise.reject(error)

    original._retry = true
    const newAccess = await refreshAccessToken()
    if (!newAccess) {
      clearAdminSession()
      return Promise.reject(error)
    }
    original.headers = original.headers || {}
    original.headers.Authorization = `Bearer ${newAccess}`
    return axios(original)
  }
)

const nativeFetch = window.fetch.bind(window)
window.fetch = async (input, init = {}) => {
  const inputUrl = typeof input === 'string' ? input : input?.url || ''
  const isApiCall = inputUrl.includes('/api/')
  if (!isApiCall) {
    return nativeFetch(input, init)
  }

  const headers = new Headers(init.headers || (input instanceof Request ? input.headers : {}))
  const token = getAccessToken()
  if (token && !headers.get('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  let response = await nativeFetch(input, { ...init, headers })
  if (response.status !== 401) {
    return response
  }

  const newAccess = await refreshAccessToken()
  if (!newAccess) {
    clearAdminSession()
    return response
  }

  headers.set('Authorization', `Bearer ${newAccess}`)
  response = await nativeFetch(input, { ...init, headers })
  return response
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
