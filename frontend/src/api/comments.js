import { apiRequest } from './client'

export async function getComments(ideaId, { signal } = {}) {
  const response = await apiRequest(`/api/ideas/${encodeURIComponent(ideaId)}/comments`, {
    signal,
  })
  return response.data
}

export async function createComment(ideaId, content) {
  const response = await apiRequest(`/api/ideas/${encodeURIComponent(ideaId)}/comments`, {
    method: 'POST',
    body: { content },
  })
  return response.data
}

export async function updateComment(commentId, content) {
  const response = await apiRequest(`/api/comments/${encodeURIComponent(commentId)}`, {
    method: 'PATCH',
    body: { content },
  })
  return response.data
}

export async function deleteComment(commentId) {
  const response = await apiRequest(`/api/comments/${encodeURIComponent(commentId)}`, {
    method: 'DELETE',
  })
  return response.data
}
