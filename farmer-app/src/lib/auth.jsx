import { useQueryClient } from '@tanstack/react-query'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { api, session } from './api'
import { forget, keep, restore } from './kept'
import { storage } from './storage'
import { forgetPopped } from './useMessages'
import { stopReminders } from './useReminders'

const KEY = 'agriconnect.token'
const USER = 'agriconnect.user'
const AuthContext = createContext(null)
export const useAuth = () => useContext(AuthContext)

export function AuthProvider({ children }) {
  const queryClient = useQueryClient()
  // 'starting', 'out', 'newPassword' (first login) or 'in'
  const [state, setState] = useState('starting')
  // The consultant ("the doctor") gets other screens than a farmer. An app that was logged in before doctors could log in has a farmer.
  const [user, setUser] = useState(null)
  const givenPassword = useRef(null)

  const logout = useCallback(() => {
    session.setToken(null)
    givenPassword.current = null
    storage.remove(KEY).catch(() => {})
    storage.remove(USER).catch(() => {})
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
        setUser(token ? JSON.parse((await storage.get(USER).catch(() => null)) ?? 'null') : null)
        if (token) await restore(queryClient)
        else forget()
        setState(token ? 'in' : 'out')
      },
      () => setState('out'),
    )
  }, [logout, queryClient])

  const value = useMemo(() => {
    const start = async ({ token, user: who }) => {
      session.setToken(token)
      await storage.set(USER, JSON.stringify(who)).catch(() => {})
      await storage.set(KEY, token).catch(() => {}) // still logged in until the app is closed
      setUser(who)
    }
    return {
      state,
      doctor: user?.role === 'CONSULTANT' ? user : null,
      logout,
      login: async (mobile, password) => {
        const result = await api.post('/auth/login', { mobile, password })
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
  }, [state, user, logout, queryClient])

  return <AuthContext value={value}>{children}</AuthContext>
}
