
import { createContext, useContext, useState } from 'react'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [farmer, setFarmer] = useState(() => {
    const savedFarmer = localStorage.getItem('farmer')
    return savedFarmer ? JSON.parse(savedFarmer) : null
  })

  const [token, setToken] = useState(() => {
    return localStorage.getItem('token')
  })

  const login = (loginData) => {
    const { token, farmer } = loginData

    localStorage.setItem('token', token)
    localStorage.setItem('farmer', JSON.stringify(farmer))

    setToken(token)
    setFarmer(farmer)
  }

  const logout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('farmer')

    setToken(null)
    setFarmer(null)
  }

  return (
    <AuthContext.Provider
      value={{
        farmer,
        token,
        isAuthenticated: Boolean(token),
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
