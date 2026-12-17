import { useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { UpvoteIcon } from './icons'
import { castVote, withdrawVote } from '../api/votes'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

export default function VoteButton({ idea, onUpdate, variant = 'card', className = '' }) {
  const { user } = useAuth()
  const { pushToast } = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const [pending, setPending] = useState(false)
  const pendingRef = useRef(false)

  const voted = Boolean(idea.hasVoted)
  const count = Number(idea.voteCount) || 0
  const isApproved = idea.status === 'approved'
  const disabled = !isApproved || pending

  async function handleClick() {
    if (pendingRef.current) {
      return
    }

    if (!user) {
      pushToast('Please log in to vote on ideas.', 'info')
      navigate('/login', { state: { from: `${location.pathname}${location.search}` } })
      return
    }

    if (!isApproved) {
      pushToast('Only approved ideas can receive votes.', 'info')
      return
    }

    const previousVoted = voted
    const previousCount = count
    const nextVoted = !previousVoted
    const optimisticCount = Math.max(0, previousCount + (nextVoted ? 1 : -1))

    pendingRef.current = true
    setPending(true)
    onUpdate?.({ id: idea.id, hasVoted: nextVoted, voteCount: optimisticCount })

    try {
      const updatedIdea = nextVoted ? await castVote(idea.id) : await withdrawVote(idea.id)
      onUpdate?.(updatedIdea)
      pushToast(nextVoted ? 'Vote added.' : 'Vote removed.', 'success')
    } catch (error) {
      onUpdate?.({ id: idea.id, hasVoted: previousVoted, voteCount: previousCount })

      if (error?.status === 401) {
        pushToast('Please log in to vote.', 'error')
        navigate('/login', { state: { from: `${location.pathname}${location.search}` } })
      } else if (error?.status === 403) {
        pushToast(error.message || 'You are not allowed to vote on this idea.', 'error')
      } else if (error?.status === 409) {
        pushToast(error.message || 'Only approved ideas can receive votes.', 'error')
      } else if (error?.status === 429) {
        pushToast(error.message || 'Too many attempts. Please try again later.', 'error')
      } else {
        pushToast(error?.message || 'Could not update your vote. Please try again.', 'error')
      }
    } finally {
      pendingRef.current = false
      setPending(false)
    }
  }

  const voteWord = count === 1 ? 'vote' : 'votes'
  const label = !isApproved
    ? 'Voting is only available for approved ideas'
    : voted
      ? `Remove your vote from ${idea.title}. ${count} ${voteWord}.`
      : `Upvote ${idea.title}. ${count} ${voteWord}.`

  if (variant === 'details') {
    return (
      <button
        type="button"
        onClick={handleClick}
        disabled={disabled}
        aria-pressed={voted}
        aria-label={label}
        title={!isApproved ? 'Only approved ideas can receive votes' : undefined}
        className={`inline-flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
          voted
            ? 'bg-accent text-surface hover:bg-accent-hover'
            : 'border border-accent/30 bg-accent/10 text-accent hover:bg-accent/15'
        } ${className}`}
      >
        <UpvoteIcon className="h-4 w-4" />
        <span>{voted ? 'Voted' : 'Upvote'}</span>
        <span
          className={`ml-auto rounded-full px-2 py-0.5 text-xs font-semibold ${
            voted ? 'bg-surface/20 text-surface' : 'bg-accent/15 text-accent'
          }`}
        >
          {count}
        </span>
      </button>
    )
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={disabled}
      aria-pressed={voted}
      aria-label={label}
      title={!isApproved ? 'Only approved ideas can receive votes' : undefined}
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
        voted
          ? 'border-accent bg-accent text-surface hover:bg-accent-hover'
          : 'border-line bg-surface text-muted hover:border-accent/40 hover:text-accent'
      } ${className}`}
    >
      <UpvoteIcon className="h-3.5 w-3.5" />
      <span>{count}</span>
    </button>
  )
}
