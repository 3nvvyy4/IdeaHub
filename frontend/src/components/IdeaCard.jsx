import { Link } from 'react-router-dom'
import Avatar from './Avatar'
import StatusBadge from './StatusBadge'
import { CommentIcon, UpvoteIcon } from './icons'
import { formatDate, getDisplayName } from '../utils/format'

export default function IdeaCard({ idea }) {
  const authorName = getDisplayName(idea.author)
  const date = idea.publishedAt || idea.createdAt
  const voteLabel = `${idea.voteCount} ${idea.voteCount === 1 ? 'vote' : 'votes'}`
  const commentLabel = `${idea.commentCount} ${idea.commentCount === 1 ? 'comment' : 'comments'}`

  return (
    <article
      className={`card flex h-full flex-col p-5 transition-shadow hover:shadow-md ${
        idea.isFeatured ? 'border-accent/40 ring-1 ring-accent/20' : ''
      }`}
    >
      <div className="flex flex-wrap items-center gap-2">
        {idea.isFeatured && <StatusBadge featured />}
        <span className="inline-flex items-center rounded-full bg-accent/10 px-2.5 py-1 text-xs font-medium text-accent">
          {idea.category}
        </span>
      </div>

      <h2 className="mt-3 text-lg font-semibold leading-snug tracking-tight text-ink">
        <Link
          to={`/ideas/${idea.id}`}
          className="break-words transition-colors hover:text-accent"
        >
          {idea.title}
        </Link>
      </h2>

      <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-muted">
        {idea.description}
      </p>

      <div className="mt-4 flex items-center gap-2.5">
        <Avatar
          name={idea.author.fullName}
          username={idea.author.username}
          avatarUrl={idea.author.avatarUrl}
          size="sm"
        />
        <div className="min-w-0 text-xs">
          <p className="truncate font-medium text-ink">{authorName}</p>
          <p className="truncate text-muted">
            @{idea.author.username}
            {date ? ` · ${formatDate(date)}` : ''}
          </p>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-3.5">
        <div className="flex items-center gap-4 text-xs font-medium text-muted">
          <span className="inline-flex items-center gap-1.5" aria-label={voteLabel}>
            <UpvoteIcon className="h-4 w-4" />
            {idea.voteCount}
          </span>
          <span className="inline-flex items-center gap-1.5" aria-label={commentLabel}>
            <CommentIcon className="h-4 w-4" />
            {idea.commentCount}
          </span>
        </div>
        <Link
          to={`/ideas/${idea.id}`}
          className="shrink-0 text-sm font-medium text-accent transition-colors hover:text-accent-hover"
        >
          View idea <span aria-hidden="true">&rarr;</span>
        </Link>
      </div>
    </article>
  )
}
