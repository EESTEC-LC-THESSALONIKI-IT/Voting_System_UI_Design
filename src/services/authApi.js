import client from './axiosClient'

// The session lives in sessionStorage so it ends when the tab/browser closes:
// opening the site again always starts at the login page. Drop any token an
// older build left in localStorage, where it survived browser restarts.
localStorage.removeItem('token')
localStorage.removeItem('user')

export const authApi = {
    // Register new user
    register: async (userData) => {
        const response = await client.post('/auth/register', userData)
        return response.data // { message, userId, username }
    },

    // Login
    login: async (credentials) => {
        const response = await client.post('/auth/login', credentials)
        const { token, username, role, userId, loginProperty } = response.data

        sessionStorage.setItem('token', token)
        sessionStorage.setItem('user', JSON.stringify({ username, role, userId, loginProperty }))

        return response.data
    },

    // Logout
    logout: () => {
        sessionStorage.removeItem('token')
        sessionStorage.removeItem('user')
    },

    // Get current user from sessionStorage
    getCurrentUser: () => {
        const userStr = sessionStorage.getItem('user')
        return userStr ? JSON.parse(userStr) : null
    },

    // Check if user is authenticated
    isAuthenticated: () => {
        return !!sessionStorage.getItem('token')
    },
}