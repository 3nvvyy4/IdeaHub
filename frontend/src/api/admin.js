import { apiRequest } from './client'

export async function getAdminIdeas(status = 'pending', { signal } = {}) {
  const params = new URLSearchParams()
  if (status) {
    params.set('status', status)
  }
  const query = params.toString()
  const response = await apiRequest(`/api/admin/ideas${query ? `?${query}` : ''}`, { signal })
  return Array.isArray(response?.data) ? response.data : []
}

export async function approveIdea(ideaId) {
  const response = await apiRequest(`/api/admin/ideas/${encodeURIComponent(ideaId)}/approve`, {
    method: 'POST',
  })
  return response.data
}

export async function rejectIdea(ideaId, reason) {
  const response = await apiRequest(`/api/admin/ideas/${encodeURIComponent(ideaId)}/reject`, {
    method: 'POST',
    body: { reason },
  })
  return response.data
}

export async function pinIdea(ideaId) {
  const response = await apiRequest(`/api/admin/ideas/${encodeURIComponent(ideaId)}/pin`, {
    method: 'POST',
  })
  return response.data
}

export async function unpinIdea(ideaId) {
  const response = await apiRequest(`/api/admin/ideas/${encodeURIComponent(ideaId)}/unpin`, {
    method: 'POST',
  })
  return response.data
}

export async function archiveIdea(ideaId) {
  const response = await apiRequest(`/api/admin/ideas/${encodeURIComponent(ideaId)}/archive`, {
    method: 'POST',
  })
  return response.data
}

export async function restoreIdea(ideaId) {
  const response = await apiRequest(`/api/admin/ideas/${encodeURIComponent(ideaId)}/restore`, {
    method: 'POST',
  })
  return response.data
}

export async function setCommentHidden(commentId, isHidden) {
  const response = await apiRequest(`/api/admin/comments/${encodeURIComponent(commentId)}`, {
    method: 'PATCH',
    body: { isHidden },
  })
  return response.data
}
