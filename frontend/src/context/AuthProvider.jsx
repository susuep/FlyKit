import { useCallback, useEffect, useMemo, useState } from 'react'
import { authApi } from '../api'
import { onUnauthorized, tokenStore } from '../api/client'
import { AuthContext } from './auth-context'

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  // Sans jeton enregistré, il n'y a rien à vérifier : on est prêt tout de suite.
  const [ready, setReady] = useState(() => !tokenStore.get())

  useEffect(() => {
    onUnauthorized(() => setUser(null))
    if (!tokenStore.get()) return undefined

    let cancelled = false
    authApi
      .me()
      .then((me) => {
        if (!cancelled) setUser(me)
      })
      .catch(() => {
        /* jeton refusé ou serveur injoignable : on reste déconnecté */
      })
      .finally(() => {
        if (!cancelled) setReady(true)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const login = useCallback(async (credentials) => {
    // le backend renvoie { token, utilisateur }
    const { token, utilisateur: me } = await authApi.login(credentials)
    tokenStore.set(token)
    setUser(me)
    return me
  }, [])

  const register = useCallback(async (details) => {
    const { token, utilisateur: me } = await authApi.register(details)
    tokenStore.set(token)
    setUser(me)
    return me
  }, [])

  const updateProfile = useCallback(async (changes) => {
    setUser(await authApi.updateMe(changes))
  }, [])

  const logout = useCallback(async () => {
    try {
      await authApi.logout()
    } catch {
      /* même si le serveur ne répond pas, on oublie la session localement */
    }
    tokenStore.clear()
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({ user, ready, login, register, logout, updateProfile }),
    [user, ready, login, register, logout, updateProfile],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
