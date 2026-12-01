import React, { useEffect, useState } from "react"

import { GoGitMerge } from "react-icons/go"

import { AnimatedLink } from "@components"
import { fetchData } from "@utils"

import { Contribution } from "../types"

const GITHUB_USERNAME = "aashutoshrathi"
const CONTRIBUTIONS_URL = `https://api.github.com/search/issues?q=type:pr+is:merged+author:${GITHUB_USERNAME}+-user:${GITHUB_USERNAME}&sort=updated&order=desc&per_page=8`
const CACHE_KEY = "github-contributions"
const CACHE_TTL = 60 * 60 * 1000 // 1 hour

const repoFullName = (repositoryUrl: string): string =>
  repositoryUrl.replace("https://api.github.com/repos/", "")

const formatMergedAt = (mergedAt?: string | null): string | null => {
  if (!mergedAt) return null
  return new Date(mergedAt).toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
  })
}

type ContributionsCache = { data: Contribution[]; ts: number }

const loadCache = (): { data: Contribution[]; fresh: boolean } | null => {
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    /* Older entries were a bare array; treat them as stale so they migrate */
    if (Array.isArray(parsed)) {
      return { data: parsed as Contribution[], fresh: false }
    }
    if (parsed && Array.isArray(parsed.data)) {
      const cache = parsed as ContributionsCache
      return { data: cache.data, fresh: Date.now() - cache.ts < CACHE_TTL }
    }
  } catch {}
  return null
}

const saveCache = (data: Contribution[]) => {
  try {
    const cache: ContributionsCache = { data, ts: Date.now() }
    localStorage.setItem(CACHE_KEY, JSON.stringify(cache))
  } catch {}
}

const Contributions: React.FC = () => {
  const [contributions, setContributions] = useState<Contribution[] | null>(
    null
  )
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const cached = loadCache()
    if (cached) setContributions(cached.data)
    if (cached?.fresh) return

    fetchData<{ items: Contribution[] }>(CONTRIBUTIONS_URL)
      .then((data) => {
        setContributions(data.items)
        saveCache(data.items)
      })
      .catch(() => {
        if (process.env.NODE_ENV === "development") {
          console.error("Failed to fetch contributions.")
        }
        if (!cached) setFailed(true)
      })
  }, [])

  if (failed) {
    return (
      <section className="mt-12">
        <h2 className="mb-4 text-2xl font-bold">Open Source Contributions</h2>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Could not load contributions right now.
        </p>
      </section>
    )
  }

  if (!contributions || contributions.length === 0) return null

  return (
    <section className="mt-12">
      <h2 className="mb-4 text-2xl font-bold">Open Source Contributions</h2>
      <ul className="space-y-3">
        {contributions.map((pr) => {
          const mergedAt = formatMergedAt(pr.pull_request?.merged_at)
          return (
            <li key={pr.id} className="flex items-start gap-3">
              <span
                className="mt-1 shrink-0 text-purple-600 dark:text-purple-400"
                title="Merged pull request"
                aria-label="Merged pull request">
                <GoGitMerge />
              </span>
              <div className="flex flex-grow flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
                <span className="flex flex-col sm:flex-row sm:items-baseline sm:gap-2">
                  <AnimatedLink href={pr.html_url}>{pr.title}</AnimatedLink>
                  <span className="text-sm text-gray-500 dark:text-gray-400">
                    {repoFullName(pr.repository_url)}
                  </span>
                </span>
                {mergedAt && (
                  <span className="shrink-0 text-sm text-gray-400 dark:text-gray-500">
                    {mergedAt}
                  </span>
                )}
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

export default Contributions
