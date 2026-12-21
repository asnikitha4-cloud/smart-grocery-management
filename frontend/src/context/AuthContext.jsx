
import { createContext, useContext, useEffect, useState } from 'react'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
        const [currentUser, setCurrentUser] = useState(null)
        const [authLoading, setAuthLoading] = useState(true)

        useEffect(() => {
                async function checkSession() {
                        try {
                                const response = await fetch('/api/auth/me', {
                                        credentials: 'include'
                                })

                                if (response.ok) {
                                        const data = await response.json()
                                        setCurrentUser(data.user)
                                }
                        } catch (error) {
                                console.error('Session check failed:', error)
                        } finally {
                                setAuthLoading(false)
                        }
                }

                checkSession()
        }, [])

        function startDemoSession(email) {
                setCurrentUser({ email: email.trim().toLowerCase() })
        }

        async function endDemoSession() {
                try {
                        await fetch('/api/auth/logout', {
                                method: 'POST',
                                credentials: 'include'
                        })
                } finally {
                        setCurrentUser(null)
                }
        }

        return (
                <AuthContext.Provider value={{
                        currentUser,
                        setCurrentUser,
                        authLoading,
                        startDemoSession,
                        endDemoSession
                }}>
                        {children}
                </AuthContext.Provider>
        )
}

export function useAuth() {
        const context = useContext(AuthContext)
        if (!context) throw new Error('useAuth must be used within an AuthProvider')
        return context
}
