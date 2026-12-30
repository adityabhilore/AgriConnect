const BASE = import.meta.env.VITE_API_URL ?? ''
const TOKEN_KEY = 'agriconnect.token'

export const token = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (value) => localStorage.setItem(TOKEN_KEY, value),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

export class ApiError extends Error {
  constructor(status, message, fields = {}) {
    super(message)
    this.status = status
    this.fields = fields // field name -> what is wrong with it
  }
}

let onLoggedOut = () => {}
/** Called when the server no longer accepts our login. */
export const setLoggedOutHandler = (handler) => {
  onLoggedOut = handler
}

async function call(method, path, body, read = (response) => response.json()) {
  const sentToken = token.get()
  let response
  try {
    response = await fetch(`${BASE}/api${path}`, {
      method,
      headers: {
        ...(sentToken && { Authorization: `Bearer ${sentToken}` }),
        ...(body !== undefined && { 'Content-Type': 'application/json' }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    // What was sent may have arrived, only the answer got lost
    throw new ApiError(
      0,
      method === 'GET'
        ? 'No connection to the server. Check your internet and try again.'
        : 'No connection to the server. Check your internet, and look if it was already saved before you try again.',
    )
  }
  if (response.status === 204) return null
  if (response.ok) return read(response).catch(() => null)
  const data = await response.json().catch(() => null)
  if (response.status === 401 && sentToken) onLoggedOut()
  throw new ApiError(
    response.status,
    data?.detail ?? 'The server did not respond properly. Try again in a minute.',
    data?.errors,
  )
}

export const api = {
  get: (path, params = {}) => {
    const query = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ''),
    ).toString()
    return call('GET', query ? `${path}?${query}` : path)
  },
  post: (path, body = {}) => call('POST', path, body),
  put: (path, body) => call('PUT', path, body),
  delete: (path) => call('DELETE', path),
  /** A picture, which needs the login too and so cannot be a plain image address */
  blob: (path) => call('GET', path, undefined, (response) => response.blob()),
}
