import { apiRequest } from './client'

export async function setCommentHidden(commentId, isHidden) {
  const response = await apiRequest(`/api/admin/comments/${encodeURIComponent(commentId)}`, {
    method: 'PATCH',
    body: { isHidden },
  })
  return response.data
}
