import React, { useEffect, useState } from "react"

import {
  AnimatedLink,
  Contributions,
  FreeGames,
  Projects,
  SEO,
} from "@components"

type CalendarComponent = React.ComponentType<{ monthsToShow: number }>

/* Kept as constants so the link-preview cacher doesn't treat the API
   endpoints as pages to fetch an Open Graph card for. */
const GITHUB_API = "https://api.github.com"
const CONTRIBUTIONS_API = "https://github-contributions-api.jogruber.de"

const CalendarSkeleton: React.FC = () => (
  <div
    className="h-[146px] w-full max-w-[860px] animate-pulse rounded-lg bg-gray-100 dark:bg-slate-800"
    role="status"
    aria-label="Loading contribution graph"
  />
)

const WorkPage: React.FC = () => {
  const [monthsToShow, setMonthsToShow] = useState(12)
  const [Calendar, setCalendar] = useState<CalendarComponent | null>(null)

  /*
   * The contribution graph is a client-fetched widget that pulls in date-fns,
   * tinycolor2 and react-tooltip (~45 kB gzipped). Import it after hydration
   * so the page's own code and the GitHub requests are not blocked behind it.
   */
  useEffect(() => {
    let cancelled = false
    import("../components/github-calendar").then((mod) => {
      if (!cancelled) setCalendar(() => mod.default)
    })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    let frame = 0

    const calculateMonths = () => {
      const width = window.innerWidth
      const padding = 32 // Account for page padding
      const availableWidth = width - padding
      const monthWidth = 90 // Approx width per month

      // Calculate how many months can fit, max 12
      const months = Math.floor(availableWidth / monthWidth)
      return Math.min(Math.max(months, 1), 12)
    }

    const updateMonths = () => {
      if (frame) return
      frame = requestAnimationFrame(() => {
        frame = 0
        setMonthsToShow(calculateMonths())
      })
    }

    updateMonths()
    window.addEventListener("resize", updateMonths)

    return () => {
      window.removeEventListener("resize", updateMonths)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [])

  return (
    <>
      <div className="mx-auto mt-6 max-w-3xl px-2 text-center">
        <h1 className="text-3xl font-bold tracking-tight">Work &amp; Play</h1>
        <p className="mt-2 text-gray-600 dark:text-gray-300">
          Code that shipped, games you can play tonight, and the commit graph to
          prove I was there.
        </p>
        <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">
          Want the short version?{" "}
          <AnimatedLink href="https://files.aashutosh.dev/resume.pdf#navpanes=0">
            Grab the résumé
          </AnimatedLink>
          .
        </p>
      </div>
      <div className="my-8 flex justify-center text-center overflow-x-auto">
        {Calendar ? (
          <Calendar monthsToShow={monthsToShow} />
        ) : (
          <CalendarSkeleton />
        )}
      </div>
      <FreeGames />
      <div className="mt-12">
        <h2 className="mb-1 text-2xl font-bold tracking-tight">Open Source</h2>
        <p className="mb-4 text-sm text-gray-500 dark:text-gray-400">
          A few favorites from GitHub - sorted by recent activity or stars.
          Contributions live below.
        </p>
        <Projects />
      </div>
      <Contributions />
    </>
  )
}

export default WorkPage

export const Head = () => (
  <>
    <SEO title="Work" />
    {/* The page fetches from both as soon as it hydrates */}
    <link rel="preconnect" href={GITHUB_API} />
    <link rel="preconnect" href={CONTRIBUTIONS_API} />
  </>
)
