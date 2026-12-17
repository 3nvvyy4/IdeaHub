import { apiRequest } from './client'

export async function signup(payload) {
  const response = await apiRequest('/api/auth/signup', {
    method: 'POST',
    body: payload,
    skipAuthHandler: true,
  })
  return response.data
}

export async function login(payload) {
  const response = await apiRequest('/api/auth/login', {
    method: 'POST',
    body: payload,
    skipAuthHandler: true,
  })
  return response.data
}

export async function logout() {
  const response = await apiRequest('/api/auth/logout', { method: 'POST' })
  return response.data
}

export async function getCurrentUser(options) {
  const response = await apiRequest('/api/auth/me', options)
  return response.data
}
