import React, { useEffect, useState } from 'react'
import api from '../utils/axios';

export const AuthContext = React.createContext()

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null)
    const [loading, setLoading] = useState(true)
    useEffect(() => {
        const storedUser = localStorage.getItem('user')
        if (storedUser) {
            setUser(JSON.parse(storedUser))
        }
        setLoading(false)
    }, [])
    const login = async (email, password) => {
        try {
            const { data } = await api.post('/auth/login', { email, password })
            setUser(data)
            localStorage.setItem('user', JSON.stringify(data))
            localStorage.setItem('token', data.token)
            return data
        } catch (error) {
            console.error("Login error:", error)
            throw error.response?.data || error
        }
    }

    const register = async (name, email, password) => {
        try {
            const { data } = await api.post('/auth/register', { name, email, password })
            localStorage.setItem('user', JSON.stringify(data))
            localStorage.setItem('email', email)
            return data
        } catch (error) {
            console.error("Registration error:", error)
            throw error
        }
    }

    const verifyOTP = async (email, otp) => {
        try {
            const { data } = await api.post('/auth/verify-otp', { email, otp })
            setUser(data)
            localStorage.setItem('user', JSON.stringify(data))
            localStorage.setItem('token', data.token)
            return data
        } catch (error) {
            console.error("OTP verification error:", error)
            throw error.response?.data || error
        }
    }
    const logout = () => {
        setUser(null)
        localStorage.removeItem('user')
        localStorage.removeItem('token')
    }
    return (
        <AuthContext.Provider value={{ user, loading, login, logout, verifyOTP, register }}>
            {children}
        </AuthContext.Provider>
    )
}