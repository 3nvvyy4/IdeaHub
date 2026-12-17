import { apiRequest } from './client'

export async function getProfile({ signal } = {}) {
  const response = await apiRequest('/api/profile', { signal })
  return response.data
}

export async function updateProfile(payload) {
  const response = await apiRequest('/api/profile', {
    method: 'PATCH',
    body: payload,
  })
  return response.data
}
