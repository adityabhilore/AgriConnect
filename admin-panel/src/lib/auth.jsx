import { useQueryClient } from '@tanstack/react-query'
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api, setLoggedOutHandler, token } from './api'

const AuthContext = createContext(null)
export const useAuth = () => useContext(AuthContext)

export function AuthProvider({ children }) {
  const queryClient = useQueryClient()
  // undefined: still finding out, null: logged out
  const [user, setUser] = useState(token.get() ? undefined : null)
  const [startError, setStartError] = useState(null)

  const logout = useCallback(() => {
    token.clear()
    queryClient.clear()
    setUser(null)
  }, [queryClient])

  const loadUser = useCallback(() => {
    setStartError(null)
    api.get('/auth/me').then(setUser, (error) => {
      if (error.status !== 401) setStartError(error)
    })
  }, [])

  useEffect(() => {
    setLoggedOutHandler(logout)
    if (token.get()) loadUser()
  }, [logout, loadUser])

  const value = useMemo(() => {
    const start = (session) => {
      token.set(session.token)
      setUser(session.user)
    }
    return {
      user,
      startError,
      retry: loadUser,
      logout,
      login: async (mobile, password) => {
        const session = await api.post('/auth/login', { mobile, password })
        if (session.user.role !== 'CONSULTANT') {
          throw new Error('This panel is for the consultant. Farmers log in from the farmer app.')
        }
        start(session)
      },
      changePassword: async (currentPassword, newPassword) =>
        start(await api.post('/auth/change-password', { currentPassword, newPassword })),
    }
  }, [user, startError, loadUser, logout])

  return <AuthContext value={value}>{children}</AuthContext>
}
