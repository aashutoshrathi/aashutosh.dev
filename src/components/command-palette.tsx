import React, { useEffect, useMemo, useRef, useState } from "react"

import { useLocation } from "@gatsbyjs/reach-router"
import { graphql, navigate, useStaticQuery } from "gatsby"
import { createPortal } from "react-dom"
import {
  FiArrowUpRight,
  FiCommand,
  FiFileText,
  FiGithub,
  FiHome,
  FiMail,
  FiMoon,
  FiRss,
  FiSearch,
  FiUser,
  FiZap,
} from "react-icons/fi"

import { applyTheme, getCurrentTheme } from "@utils"

import type { Project } from "../types"

type Group = "Pages" | "Posts" | "Projects" | "Actions"

interface PaletteItem {
  id: string
  group: Group
  title: string
  subtitle?: string
  keywords?: string
  icon: React.ReactNode
  run: () => void
}

interface PaletteQuery {
  allMdx: {
    nodes: Array<{
      frontmatter: {
        title: string
        slug: string
        date: string
      }
    }>
  }
}

const PAGES: PaletteItem[] = [
  {
    id: "page-home",
    group: "Pages",
    title: "Home",
    subtitle: "Start here",
    keywords: "home index start",
    icon: <FiHome />,
    run: () => navigate("/"),
  },
  {
    id: "page-work",
    group: "Pages",
    title: "Work & Play",
    subtitle: "Projects, games, contributions",
    keywords: "work projects games github",
    icon: <FiZap />,
    run: () => navigate("/work"),
  },
  {
    id: "page-blog",
    group: "Pages",
    title: "Blog",
    subtitle: "Nibbles and longer posts",
    keywords: "blog writing posts articles",
    icon: <FiFileText />,
    run: () => navigate("/blog"),
  },
  {
    id: "page-now",
    group: "Pages",
    title: "Now",
    subtitle: "What I'm up to",
    keywords: "now currently status",
    icon: <FiUser />,
    run: () => navigate("/now"),
  },
  {
    id: "page-uses",
    group: "Pages",
    title: "Uses",
    subtitle: "Tools, hardware, setup",
    keywords: "uses setup tools hardware",
    icon: <FiCommand />,
    run: () => navigate("/uses"),
  },
  {
    id: "page-about",
    group: "Pages",
    title: "About",
    subtitle: "The git log of my career",
    keywords: "about timeline career resume",
    icon: <FiUser />,
    run: () => navigate("/timeline"),
  },
]

const ACTIONS: PaletteItem[] = [
  {
    id: "action-theme",
    group: "Actions",
    title: "Toggle theme",
    subtitle: "Light / dark",
    keywords: "theme dark light appearance",
    icon: <FiMoon />,
    run: () => {
      applyTheme(getCurrentTheme() === "dark" ? "light" : "dark")
    },
  },
  {
    id: "action-email",
    group: "Actions",
    title: "Email me",
    subtitle: "me@aashutosh.dev",
    keywords: "email contact mail hire",
    icon: <FiMail />,
    run: () => {
      window.location.href = "mailto:me@aashutosh.dev"
    },
  },
  {
    id: "action-github",
    group: "Actions",
    title: "GitHub profile",
    subtitle: "@aashutoshrathi",
    keywords: "github code source",
    icon: <FiGithub />,
    run: () => {
      window.open(
        "https://github.com/aashutoshrathi",
        "_blank",
        "noopener,noreferrer"
      )
    },
  },
  {
    id: "action-rss",
    group: "Actions",
    title: "RSS feed",
    subtitle: "/rss.xml",
    keywords: "rss feed subscribe",
    icon: <FiRss />,
    run: () => {
      window.open("/rss.xml", "_blank", "noopener,noreferrer")
    },
  },
  {
    id: "action-llms",
    group: "Actions",
    title: "llms.txt",
    subtitle: "The unabridged tour",
    keywords: "llms txt ai crawler",
    icon: <FiFileText />,
    run: () => {
      window.open("/llms.txt", "_blank", "noopener,noreferrer")
    },
  },
  {
    id: "action-matrix",
    group: "Actions",
    title: "Matrix mode",
    subtitle: "Wake up, Neo",
    keywords: "matrix konami easter egg",
    icon: <FiZap />,
    run: () => {
      window.dispatchEvent(new CustomEvent("aashutosh:matrix"))
    },
  },
]

const loadProjectItems = (): PaletteItem[] => {
  try {
    const raw = localStorage.getItem("github-projects")
    if (!raw) return []
    const parsed = JSON.parse(raw)
    const list: Project[] = Array.isArray(parsed) ? parsed : parsed?.data
    if (!Array.isArray(list)) return []
    return list.slice(0, 10).map((project) => ({
      id: `project-${project.id ?? project.name}`,
      group: "Projects" as const,
      title: project.name,
      subtitle: project.description ?? project.language ?? "GitHub project",
      keywords: `${project.name} ${project.language ?? ""} ${
        project.description ?? ""
      }`,
      icon: <FiGithub />,
      run: () => {
        window.open(
          project.homepage || project.html_url,
          "_blank",
          "noopener,noreferrer"
        )
      },
    }))
  } catch {
    return []
  }
}

const GROUPS: Group[] = ["Pages", "Posts", "Projects", "Actions"]

const CommandPalette: React.FC = () => {
  const data = useStaticQuery<PaletteQuery>(graphql`
    query {
      allMdx(sort: { frontmatter: { date: DESC } }) {
        nodes {
          frontmatter {
            title
            slug
            date
          }
        }
      }
    }
  `)

  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [active, setActive] = useState(0)
  const [projects, setProjects] = useState<PaletteItem[]>([])
  const inputRef = useRef<HTMLInputElement | null>(null)
  const previousFocus = useRef<HTMLElement | null>(null)
  const activeRef = useRef<HTMLButtonElement | null>(null)
  const skipFocusRestore = useRef(false)
  const { pathname } = useLocation()

  const posts = useMemo<PaletteItem[]>(
    () =>
      data.allMdx.nodes.map((node) => ({
        id: `post-${node.frontmatter.slug}`,
        group: "Posts" as const,
        title: node.frontmatter.title,
        subtitle: node.frontmatter.date,
        keywords: `${node.frontmatter.title} ${node.frontmatter.slug} blog post`,
        icon: <FiFileText />,
        run: () => navigate(`/blog/${node.frontmatter.slug}`),
      })),
    [data.allMdx.nodes]
  )

  const items = useMemo(
    () => [...PAGES, ...posts, ...projects, ...ACTIONS],
    [posts, projects]
  )

  const filtered = useMemo(() => {
    const value = query.trim().toLowerCase()
    if (!value) return items
    return items.filter((item) =>
      `${item.title} ${item.subtitle ?? ""} ${item.keywords ?? ""}`
        .toLowerCase()
        .includes(value)
    )
  }, [items, query])

  const grouped = useMemo(() => {
    let index = 0
    return GROUPS.map((group) => {
      const groupItems = filtered
        .filter((item) => item.group === group)
        .map((item) => ({ item, index: index++ }))
      return { group, items: groupItems }
    }).filter((entry) => entry.items.length > 0)
  }, [filtered])

  const close = (restoreFocus = true) => {
    skipFocusRestore.current = !restoreFocus
    setOpen(false)
    setQuery("")
    setActive(0)
  }

  const openPalette = () => {
    skipFocusRestore.current = false
    setProjects(loadProjectItems())
    setQuery("")
    setActive(0)
    setOpen(true)
  }

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        (event.metaKey || event.ctrlKey) &&
        !event.shiftKey &&
        !event.altKey &&
        event.key.toLowerCase() === "k"
      ) {
        event.preventDefault()
        if (open) close()
        else openPalette()
        return
      }
      if (event.key === "Escape" && open) close()
    }

    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [open])

  useEffect(() => {
    if (!open) return
    previousFocus.current = document.activeElement as HTMLElement | null
    const id = window.setTimeout(() => inputRef.current?.focus(), 20)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      window.clearTimeout(id)
      document.body.style.overflow = previousOverflow
      if (!skipFocusRestore.current) previousFocus.current?.focus?.()
      skipFocusRestore.current = false
    }
  }, [open])

  /* Back/Forward while open should not leave the dialog on the new route */
  useEffect(() => {
    if (!open) return
    skipFocusRestore.current = true
    setOpen(false)
    setQuery("")
    setActive(0)
  }, [pathname])

  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: "nearest" })
  }, [active])

  useEffect(() => {
    setActive(0)
  }, [query])

  if (!open || typeof document === "undefined") return null

  const run = (item: PaletteItem) => {
    const isNavigation = item.group === "Pages" || item.group === "Posts"
    close(!isNavigation)
    item.run()
  }

  const onInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault()
      if (!filtered.length) return
      setActive((current) => Math.min(current + 1, filtered.length - 1))
    } else if (event.key === "ArrowUp") {
      event.preventDefault()
      if (!filtered.length) return
      setActive((current) => Math.max(current - 1, 0))
    } else if (event.key === "Enter") {
      event.preventDefault()
      const item = filtered[active]
      if (item) run(item)
    } else if (event.key === "Escape") {
      event.preventDefault()
      close()
    }
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-start justify-center bg-slate-950/40 px-4 pt-[12vh] backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) close()
      }}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        onKeyDown={(event) => {
          if (event.key === "Tab") event.preventDefault()
        }}
        className="fade-in-up w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-950/20 dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-3 dark:border-slate-800">
          <FiSearch className="size-4 shrink-0 text-slate-400" />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={onInputKeyDown}
            role="combobox"
            aria-expanded="true"
            aria-controls="command-palette-results"
            aria-activedescendant={filtered[active]?.id}
            aria-autocomplete="list"
            aria-label="Search pages, posts, projects and actions"
            placeholder="Jump to a page, post, project, or action…"
            className="min-w-0 flex-1 bg-transparent text-[15px] text-slate-900 outline-none placeholder:text-slate-400 dark:text-slate-50"
          />
          <kbd className="hidden rounded border border-slate-200 px-1.5 py-0.5 font-mono text-[10px] text-slate-400 sm:inline dark:border-slate-700">
            esc
          </kbd>
        </div>

        <div
          id="command-palette-results"
          role="listbox"
          aria-label="Command results"
          className="max-h-[60vh] overflow-y-auto px-2 py-2">
          {filtered.length === 0 && (
            <p
              role="presentation"
              className="px-3 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
              Nothing found for “{query}”.
            </p>
          )}

          {grouped.map(({ group, items: groupItems }) => (
            <div
              key={group}
              role="group"
              aria-labelledby={`palette-group-${group.toLowerCase()}`}
              className="mb-1">
              <p
                id={`palette-group-${group.toLowerCase()}`}
                className="px-3 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-widest text-slate-400 dark:text-slate-500">
                {group}
              </p>
              {groupItems.map(({ item, index }) => {
                const isActive = index === active
                return (
                  <button
                    key={item.id}
                    id={item.id}
                    ref={isActive ? activeRef : undefined}
                    type="button"
                    role="option"
                    tabIndex={-1}
                    aria-selected={isActive}
                    onMouseEnter={() => setActive(index)}
                    onClick={() => run(item)}
                    className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors ${
                      isActive
                        ? "bg-blue-50 text-blue-900 dark:bg-slate-800 dark:text-slate-50"
                        : "text-slate-700 dark:text-slate-300"
                    }`}>
                    <span
                      className={`shrink-0 ${
                        isActive
                          ? "text-blue-600 dark:text-blue-400"
                          : "text-slate-400"
                      }`}>
                      {item.icon}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">
                        {item.title}
                      </span>
                      {item.subtitle && (
                        <span className="block truncate text-xs text-slate-500 dark:text-slate-400">
                          {item.subtitle}
                        </span>
                      )}
                    </span>
                    <FiArrowUpRight
                      className={`size-3.5 shrink-0 transition-opacity ${
                        isActive ? "opacity-100" : "opacity-0"
                      }`}
                    />
                  </button>
                )
              })}
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 px-4 py-2 text-[11px] text-slate-400 dark:border-slate-800 dark:text-slate-500">
          <span className="flex items-center gap-3">
            <span>↑↓ navigate</span>
            <span>↵ select</span>
          </span>
          <span className="flex items-center gap-1">
            <FiCommand className="size-3" />K to toggle
          </span>
        </div>
      </div>
    </div>,
    document.body
  )
}

export default CommandPalette
