import { apiRequest } from './client'

export async function getComments(ideaId, { signal } = {}) {
  const response = await apiRequest(`/api/ideas/${encodeURIComponent(ideaId)}/comments`, {
    signal,
  })
  return response.data
}
