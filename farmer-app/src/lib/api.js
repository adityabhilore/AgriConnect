import Constants from 'expo-constants'
import { Platform } from 'react-native'
import { net } from './net'

/**
 * During development the backend runs on the same computer as Expo, so its address is
 * taken from there. For a released app, set EXPO_PUBLIC_API_URL to the real https address.
 */
const devHost =
  Platform.OS === 'web' ? window.location.hostname : (Constants.expoConfig?.hostUri ?? 'localhost').split(':')[0]
const BASE = process.env.EXPO_PUBLIC_API_URL ?? `http://${devHost}:8080`
const TIMEOUT = 15_000

export class ApiError extends Error {
  /** status 0 means the server could not be reached */
  constructor(status, message, fields) {
    super(message)
    this.status = status
    this.fields = fields // field name -> what is wrong with it
  }
}

let token = null
let onLoggedOut = () => {}
export const session = {
  setToken: (value) => {
    token = value
  },
  onLoggedOut: (handler) => {
    onLoggedOut = handler
  },
}

async function call(method, path, body) {
  const sentToken = token
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT)
  let response, data
  try {
    response = await fetch(`${BASE}/api${path}`, {
      method,
      signal: controller.signal,
      headers: {
        ...(sentToken && { Authorization: `Bearer ${sentToken}` }),
        ...(body && { 'Content-Type': 'application/json' }),
      },
      body: body && JSON.stringify(body),
    })
    data = await response.json().catch(() => null)
    // The login page of a public Wi-Fi also answers, but not with data
    if (response.ok && method === 'GET' && data === null) throw new Error('Not our server')
    net.set(true)
  } catch {
    net.set(false)
    throw new ApiError(0, 'No connection')
  } finally {
    clearTimeout(timer)
  }
  if (response.ok) return data
  if (response.status === 401 && sentToken) onLoggedOut()
  throw new ApiError(response.status, data?.detail, data?.errors)
}

export const api = {
  get: (path) => call('GET', path),
  post: (path, body) => call('POST', path, body),
  put: (path, body) => call('PUT', path, body),
  delete: (path) => call('DELETE', path),
}
