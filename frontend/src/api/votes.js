import { apiRequest } from './client'

export async function castVote(ideaId) {
  const response = await apiRequest(`/api/ideas/${encodeURIComponent(ideaId)}/vote`, {
    method: 'PUT',
  })
  return response.data
}

export async function withdrawVote(ideaId) {
  const response = await apiRequest(`/api/ideas/${encodeURIComponent(ideaId)}/vote`, {
    method: 'DELETE',
  })
  return response.data
}
