import { useQueryClient } from '@tanstack/react-query'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { api, session } from './api'
import { forget, keep, restore } from './kept'
import { storage } from './storage'
import { forgetPopped } from './useMessages'
import { stopReminders } from './useReminders'

const KEY = 'agriconnect.token'
const AuthContext = createContext(null)
export const useAuth = () => useContext(AuthContext)

export class NotAFarmer extends Error {}

export function AuthProvider({ children }) {
  const queryClient = useQueryClient()
  // 'starting', 'out', 'newPassword' (first login) or 'in'
  const [state, setState] = useState('starting')
  const givenPassword = useRef(null)

  const logout = useCallback(() => {
    session.setToken(null)
    givenPassword.current = null
    storage.remove(KEY).catch(() => {})
    forget()
    stopReminders()
    forgetPopped()
    queryClient.clear()
    setState('out')
  }, [queryClient])

  useEffect(() => {
    session.onLoggedOut(logout)
    storage.get(KEY).then(
      async (token) => {
        session.setToken(token)
        if (token) await restore(queryClient)
        else forget()
        setState(token ? 'in' : 'out')
      },
      () => setState('out'),
    )
  }, [logout, queryClient])

  const value = useMemo(() => {
    const start = async ({ token }) => {
      session.setToken(token)
      await storage.set(KEY, token).catch(() => {}) // still logged in until the app is closed
    }
    return {
      state,
      logout,
      login: async (mobile, password) => {
        const result = await api.post('/auth/login', { mobile, password })
        if (result.user.role !== 'FARMER') throw new NotAFarmer()
        await start(result)
        keep(queryClient)
        givenPassword.current = password
        setState(result.user.mustChangePassword ? 'newPassword' : 'in')
      },
      chooseFirstPassword: async (password) => {
        await start(await api.post('/auth/change-password', { currentPassword: givenPassword.current, newPassword: password }))
        givenPassword.current = null
        setState('in')
      },
      skipFirstPassword: () => setState('in'),
      changePassword: async (currentPassword, newPassword) =>
        start(await api.post('/auth/change-password', { currentPassword, newPassword })),
    }
  }, [state, logout, queryClient])

  return <AuthContext value={value}>{children}</AuthContext>
}
