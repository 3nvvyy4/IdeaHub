import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import EmptyState from '../components/EmptyState'
import ErrorState from '../components/ErrorState'
import IdeaCard from '../components/IdeaCard'
import Pagination from '../components/Pagination'
import { LightbulbIcon, SearchIcon } from '../components/icons'
import { getIdeas } from '../api/ideas'
import { useAuth } from '../context/AuthContext'
import { CATEGORIES } from '../utils/constants'

const SORT_OPTIONS = [
  { value: 'popular', label: 'Popular' },
  { value: 'recent', label: 'Recent' },
]
const PAGE_SIZE = 9
const SKELETON_KEYS = [0, 1, 2, 3, 4, 5]

export default function FeedPage() {
  const { user } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()

  const rawCategory = searchParams.get('category') ?? ''
  const category = CATEGORIES.includes(rawCategory) ? rawCategory : ''
  const sort = searchParams.get('sort') === 'recent' ? 'recent' : 'popular'
  const parsedPage = Number.parseInt(searchParams.get('page') ?? '1', 10)
  const page = Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1
  const search = (searchParams.get('search') ?? '').slice(0, 100)

  const [searchText, setSearchText] = useState(search)
  const [ideas, setIdeas] = useState([])
  const [meta, setMeta] = useState({ page: 1, limit: PAGE_SIZE, total: 0, totalPages: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)

  const updateParams = useCallback(
    (updates) => {
      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current)
          Object.entries(updates).forEach(([key, value]) => {
            if (value === '' || value === null || value === undefined) {
              next.delete(key)
            } else {
              next.set(key, String(value))
            }
          })
          return next
        },
        { replace: true },
      )
    },
    [setSearchParams],
  )

  useEffect(() => {
    setSearchText(search)
  }, [search])

  useEffect(() => {
    const trimmed = searchText.trim()
    if (trimmed === search) {
      return undefined
    }
    const timer = setTimeout(() => {
      updateParams({ search: trimmed, page: '' })
    }, 350)
    return () => clearTimeout(timer)
  }, [searchText, search, updateParams])

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    setLoading(true)
    setError(null)

    getIdeas(
      { search, category, sort, page, limit: PAGE_SIZE },
      { signal: controller.signal },
    )
      .then(({ ideas: nextIdeas, meta: nextMeta }) => {
        if (!active) {
          return
        }
        setIdeas(nextIdeas)
        setMeta(nextMeta)
        setLoading(false)
      })
      .catch((requestError) => {
        if (!active || requestError?.name === 'AbortError') {
          return
        }
        setError(requestError)
        setLoading(false)
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [search, category, sort, page, reloadKey, user?.id])

  function handleIdeaUpdate(updatedIdea) {
    setIdeas((current) =>
      current.map((item) => (item.id === updatedIdea.id ? { ...item, ...updatedIdea } : item)),
    )
  }

  function handleClearFilters() {
    setSearchText('')
    updateParams({ search: '', category: '', sort: '', page: '' })
  }

  function handlePageChange(nextPage) {
    if (nextPage < 1) {
      return
    }
    updateParams({ page: nextPage <= 1 ? '' : nextPage })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const hasActiveFilters = Boolean(search || category || sort !== 'popular')
  const beyondLastPage = !loading && !error && ideas.length === 0 && meta.total > 0 && page > 1

  let resultsContent
  if (loading) {
    resultsContent = (
      <>
        <div role="status" className="sr-only">
          Loading ideas...
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
          {SKELETON_KEYS.map((key) => (
            <div key={key} className="card p-5">
              <div className="flex gap-2">
                <div className="h-6 w-20 animate-pulse rounded-full bg-ink/5" />
                <div className="h-6 w-16 animate-pulse rounded-full bg-ink/5" />
              </div>
              <div className="mt-4 h-5 w-4/5 animate-pulse rounded bg-ink/5" />
              <div className="mt-2 h-5 w-3/5 animate-pulse rounded bg-ink/5" />
              <div className="mt-4 space-y-2">
                <div className="h-3.5 w-full animate-pulse rounded bg-ink/5" />
                <div className="h-3.5 w-full animate-pulse rounded bg-ink/5" />
                <div className="h-3.5 w-2/3 animate-pulse rounded bg-ink/5" />
              </div>
              <div className="mt-5 flex items-center gap-2.5">
                <div className="h-8 w-8 animate-pulse rounded-full bg-ink/5" />
                <div className="space-y-1.5">
                  <div className="h-3 w-24 animate-pulse rounded bg-ink/5" />
                  <div className="h-3 w-20 animate-pulse rounded bg-ink/5" />
                </div>
              </div>
              <div className="mt-4 border-t border-line pt-3.5">
                <div className="h-4 w-24 animate-pulse rounded bg-ink/5" />
              </div>
            </div>
          ))}
        </div>
      </>
    )
  } else if (error) {
    resultsContent = (
      <ErrorState
        title="Couldn't load ideas"
        message={error.message}
        onRetry={() => setReloadKey((key) => key + 1)}
      />
    )
  } else if (beyondLastPage) {
    resultsContent = (
      <EmptyState
        icon={<LightbulbIcon className="h-6 w-6" />}
        title="This page has no ideas"
        description="The page you requested is past the end of the feed."
        action={
          <button type="button" onClick={() => handlePageChange(1)} className="btn-primary">
            Go to first page
          </button>
        }
      />
    )
  } else if (ideas.length === 0) {
    if (hasActiveFilters) {
      resultsContent = (
        <EmptyState
          icon={<LightbulbIcon className="h-6 w-6" />}
          title="No ideas match your filters"
          description="Try a different search term or category, or clear the filters to see everything."
          action={
            <button type="button" onClick={handleClearFilters} className="btn-secondary">
              Clear filters
            </button>
          }
        />
      )
    } else if (user) {
      resultsContent = (
        <EmptyState
          icon={<LightbulbIcon className="h-6 w-6" />}
          title="No ideas published yet"
          description="Your community hasn't published any ideas yet. Propose the first one and an admin will review it."
          action={
            <Link to="/propose" className="btn-primary">
              Propose an idea
            </Link>
          }
        />
      )
    } else {
      resultsContent = (
        <EmptyState
          icon={<LightbulbIcon className="h-6 w-6" />}
          title="No ideas published yet"
          description="Be the first to share an idea with the CSCC Tech Department. Create an account to propose one."
          action={
            <Link to="/signup" className="btn-primary">
              Sign Up
            </Link>
          }
        />
      )
    }
  } else {
    resultsContent = (
      <>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {ideas.map((idea) => (
            <IdeaCard key={idea.id} idea={idea} onUpdate={handleIdeaUpdate} />
          ))}
        </div>
        <Pagination
          page={meta.page}
          totalPages={meta.totalPages}
          onPageChange={handlePageChange}
        />
      </>
    )
  }

  return (
    <div>
      <section className="border-b border-line bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-accent">CSCC Tech Department</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
              Community ideas, shaped together
            </h1>
            <p className="mt-3 text-base leading-relaxed text-muted">
              Discover approved projects, events and improvements proposed by club members.
              Search, filter and explore what the community is building next.
            </p>
            {user ? (
              <Link to="/propose" className="btn-primary mt-6">
                Propose an idea
              </Link>
            ) : (
              <div className="mt-6 flex flex-wrap gap-3">
                <Link to="/signup" className="btn-primary">
                  Join the community
                </Link>
                <Link to="/login" className="btn-secondary">
                  Login
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="card p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <label htmlFor="feed-search" className="sr-only">
                Search ideas
              </label>
              <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                id="feed-search"
                type="search"
                value={searchText}
                onChange={(event) => setSearchText(event.target.value)}
                placeholder="Search ideas by title or description..."
                maxLength={100}
                className="input pl-10"
              />
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <div>
                <label htmlFor="feed-category" className="sr-only">
                  Category
                </label>
                <select
                  id="feed-category"
                  value={category}
                  onChange={(event) =>
                    updateParams({ category: event.target.value, page: '' })
                  }
                  className="input sm:w-44"
                >
                  <option value="">All categories</option>
                  {CATEGORIES.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              <div
                className="inline-flex rounded-lg border border-line bg-surface p-1"
                role="group"
                aria-label="Sort ideas"
              >
                {SORT_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() =>
                      updateParams({
                        sort: option.value === 'popular' ? '' : option.value,
                        page: '',
                      })
                    }
                    aria-pressed={sort === option.value}
                    className={`flex-1 rounded-md px-3.5 py-2 text-sm font-medium transition-colors ${
                      sort === option.value
                        ? 'bg-accent text-surface'
                        : 'text-muted hover:text-ink'
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <p className="min-w-0 break-words text-sm text-muted" aria-live="polite">
            {loading
              ? 'Loading ideas...'
              : error
                ? 'Could not load ideas.'
                : `${meta.total} ${meta.total === 1 ? 'idea' : 'ideas'}${
                    search ? ` matching "${search}"` : ''
                  }${category ? ` in ${category}` : ''}`}
          </p>
          {hasActiveFilters && !loading && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="text-sm font-medium text-accent transition-colors hover:text-accent-hover"
            >
              Clear filters
            </button>
          )}
        </div>

        <div className="mt-4">{resultsContent}</div>
      </div>
    </div>
  )
}
