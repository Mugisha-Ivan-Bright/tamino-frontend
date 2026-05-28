import axios, { AxiosError, type AxiosInstance, type InternalAxiosRequestConfig } from 'axios'

const BASE_URL = import.meta.env.VITE_API_BASE ?? '/api/v1'

let _getToken: () => string | null = () => null
let _onUnauthorized: (() => void) | null = null
let _onForbidden: (() => void) | null = null

export function configureAuth(getToken: () => string | null, onUnauthorized: () => void, onForbidden?: () => void) {
  _getToken = getToken
  _onUnauthorized = onUnauthorized
  _onForbidden = onForbidden ?? null
}

const client: AxiosInstance = axios.create({
  baseURL: BASE_URL,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
})

client.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = _getToken()
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

let isRedirecting = false

client.interceptors.response.use(
  (res) => res,
  (error: AxiosError<{ error?: string; message?: string }>) => {
    if (!error.response) {
      return Promise.reject(new ApiError('Network error — check your connection', 0))
    }

    const { status, data } = error.response
    const message = data?.error ?? data?.message ?? `Request failed: ${status}`

    const url = error.config?.url ?? ''
    const isAuthEndpoint = url.startsWith('/auth/verify-key') || url.startsWith('/auth/challenge')
    if (status === 401 && !isRedirecting && !isAuthEndpoint) {
      isRedirecting = true
      _onUnauthorized?.()
      isRedirecting = false
    }

    if (status === 403) {
      _onForbidden?.()
    }

    if (status >= 500) {
      console.error(`[API 5xx] ${error.config?.method?.toUpperCase()} ${error.config?.url} — ${status}: ${message}`)
    }

    return Promise.reject(new ApiError(message, status))
  },
)

export class ApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export default client
