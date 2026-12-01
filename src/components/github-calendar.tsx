import React from "react"

import GitHubCalendar from "react-github-calendar"
import { Tooltip as ReactTooltip } from "react-tooltip"

interface CalendarDay {
  date: string
  count: number
  level: 0 | 1 | 2 | 3 | 4
}

interface GitHubCalendarSectionProps {
  monthsToShow: number
}

/*
 * Kept in its own module so /work can load it after hydration: the calendar
 * drags in date-fns, tinycolor2 and react-tooltip (~45 kB gzipped), none of
 * which the rest of the page needs.
 */
const GitHubCalendarSection: React.FC<GitHubCalendarSectionProps> = ({
  monthsToShow,
}) => {
  const transformData = React.useCallback(
    (data: CalendarDay[]) => {
      if (monthsToShow >= 12) return data

      const today = new Date()
      const cutoffDate = new Date()
      cutoffDate.setMonth(cutoffDate.getMonth() - monthsToShow)

      // Find the Sunday on or before the cutoff date
      const startSunday = new Date(cutoffDate)
      startSunday.setDate(cutoffDate.getDate() - cutoffDate.getDay())

      // Find the Saturday after today (end of current week)
      const endSaturday = new Date(today)
      endSaturday.setDate(today.getDate() + (6 - today.getDay()))

      return data.filter((day) => {
        const date = new Date(day.date)
        return date >= startSunday && date <= endSaturday
      })
    },
    [monthsToShow]
  )

  return (
    <GitHubCalendar
      username="aashutoshrathi"
      fontSize={16}
      blockSize={14}
      hideColorLegend
      hideTotalCount
      transformData={transformData}>
      <ReactTooltip delayShow={10} className="custom-tooltip" />
    </GitHubCalendar>
  )
}

export default GitHubCalendarSection
