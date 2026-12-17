import { apiRequest } from './client'

export async function getIdeas(
  { search, category, sort = 'popular', page = 1, limit = 9 } = {},
  { signal } = {},
) {
  const params = new URLSearchParams()

  if (search?.trim()) {
    params.set('search', search.trim())
  }
  if (category) {
    params.set('category', category)
  }
  if (sort) {
    params.set('sort', sort)
  }
  if (page) {
    params.set('page', String(page))
  }
  if (limit) {
    params.set('limit', String(limit))
  }

  const query = params.toString()
  const response = await apiRequest(`/api/ideas${query ? `?${query}` : ''}`, { signal })
  return { ideas: response.data, meta: response.meta }
}

export async function getIdea(id, { signal } = {}) {
  const response = await apiRequest(`/api/ideas/${encodeURIComponent(id)}`, { signal })
  return response.data
}

export async function createIdea(payload) {
  const response = await apiRequest('/api/ideas', { method: 'POST', body: payload })
  return response.data
}

export async function getMyIdeas({ signal } = {}) {
  const response = await apiRequest('/api/me/ideas', { signal })
  return response.data
}

export async function updateIdea(id, payload) {
  const response = await apiRequest(`/api/ideas/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: payload,
  })
  return response.data
}

export async function withdrawIdea(id) {
  const response = await apiRequest(`/api/ideas/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
  return response.data
}
