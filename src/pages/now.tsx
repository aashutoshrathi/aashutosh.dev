import React, { useRef } from "react"

import { useGSAP } from "@gsap/react"
import gsap from "gsap"

import { AnimatedLink, SEO } from "@components"
import { shouldReduceMotion } from "@utils"

import ChessWidget from "../components/easter-eggs/chess-widget"

const LAST_UPDATED = "October 2026"

interface NowSection {
  title: string
  items: React.ReactNode[]
}

const NowPage: React.FC = () => {
  const headingRef = useRef<HTMLHeadingElement | null>(null)
  const contentRef = useRef<HTMLDivElement | null>(null)

  useGSAP(() => {
    if (shouldReduceMotion()) return

    const tl = gsap.timeline()

    tl.to(headingRef.current, {
      y: 0,
      opacity: 1,
      ease: "power3.out",
      duration: 0.25,
    })

    if (contentRef.current) {
      /* Hidden in the SSR paint (animate-init) so from() can't flash it */
      tl.set(contentRef.current, { opacity: 1 })
      tl.from(contentRef.current.children, {
        y: -8,
        opacity: 0,
        ease: "power2.out",
        stagger: 0.05,
        duration: 0.25,
      })
    }
  }, [])

  const sections: NowSection[] = [
    {
      title: "Working",
      items: [
        <>
          Making experience, APIs and dials better at{" "}
          <AnimatedLink href="https://go.regie.ai">Regie.ai</AnimatedLink>.
        </>,
      ],
    },
    {
      title: "Building",
      items: [
        <>
          <AnimatedLink href="https://github.com/aashutoshrathi/toki">
            toki
          </AnimatedLink>{" "}
          <img
            loading="lazy"
            decoding="async"
            alt="GitHub Release"
            src="https://img.shields.io/github/v/release/aashutoshrathi/toki?style=flat&label=release&color=2563eb"
            className="inline align-text-bottom"
          />{" "}
          - native macOS menu bar app for every AI coding agent you run. Tracks
          usage and spend across Claude Code, Codex, Cursor and more, with live
          sessions and{" "}
          <AnimatedLink href="https://rc.toki.aashutosh.dev">
            universal remote control
          </AnimatedLink>{" "}
          (
          <AnimatedLink href="https://github.com/aashutoshrathi/homebrew-tap">
            Homebrew tap
          </AnimatedLink>
          ).
        </>,
        <>
          <AnimatedLink href="https://github.com/aashutoshrathi/quietest">
            quietest
          </AnimatedLink>{" "}
          <img
            loading="lazy"
            decoding="async"
            alt="GitHub Release"
            src="https://img.shields.io/github/v/release/aashutoshrathi/quietest?style=flat&label=release&color=2563eb"
            className="inline align-text-bottom"
          />{" "}
          -{" "}
          <AnimatedLink href="https://quietest.aashutosh.dev">
            Chrome extension
          </AnimatedLink>{" "}
          that hides tests, mocks and snapshots in GitHub PR diffs, so you can
          review the real code in peace.
        </>,
        <>
          Weekend games:{" "}
          <AnimatedLink href="https://mnm.aashutosh.dev">
            Marker &amp; Mayhem
          </AnimatedLink>{" "}
          (Pictionary, online) and{" "}
          <AnimatedLink href="https://cr.aashutosh.dev">
            Chupa Rustam
          </AnimatedLink>{" "}
          (social deduction, online) - free, no sign-up.
        </>,
        <>
          Tiny edge experiments like{" "}
          <AnimatedLink href="https://github.com/aashutoshrathi/pratinidhi">
            pratinidhi
          </AnimatedLink>{" "}
          - because proxies are fun.
        </>,
        <>
          <strong>M3 - Money MicroManager</strong>{" "}
          <img
            loading="lazy"
            decoding="async"
            alt="WIP"
            src="https://img.shields.io/badge/WIP-64748b?style=flat"
            className="inline align-text-bottom"
          />{" "}
          - cross-platform personal finance app.
        </>,
        <>
          <AnimatedLink href="https://twoam.dev/#services">
            Upright Services
          </AnimatedLink>{" "}
          <img
            loading="lazy"
            decoding="async"
            alt="WIP"
            src="https://img.shields.io/badge/WIP-64748b?style=flat"
            className="inline align-text-bottom"
          />{" "}
          - a trust-first home services marketplace for tier-3 cities.
        </>,
      ],
    },
    {
      title: "Writing",
      items: [
        <>
          Nibbles on{" "}
          <AnimatedLink href="https://nibbles.dev">nibbles.dev</AnimatedLink>{" "}
          and the occasional longer post on{" "}
          <AnimatedLink to="/blog">this blog</AnimatedLink>.
        </>,
      ],
    },
    {
      title: "Chasing",
      items: [
        "Inbox zero (perpetually), fewer manual chores, more automation.",
      ],
    },
    {
      title: "Living",
      items: [
        "Cafe Hopping in Indiranagar with my better half",
        "Scrolling all cat memes",
      ],
    },
  ]

  return (
    <>
      <div className="mx-auto max-w-3xl px-4 py-8">
        <div className="mb-12">
          <h1
            ref={headingRef}
            className="animate-init mb-4 text-4xl font-bold opacity-0 -translate-y-3">
            Now
          </h1>
          <p className="text-lg leading-relaxed opacity-90">
            What I&apos;m up to these days. Inspired by{" "}
            <AnimatedLink href="https://nownownow.com/about">
              nownownow.com
            </AnimatedLink>
            .
          </p>
        </div>

        <div ref={contentRef} className="animate-init space-y-12 opacity-0">
          {sections.map((section) => (
            <section key={section.title}>
              <h2 className="mb-4 text-2xl font-bold">{section.title}</h2>
              <ul className="list-disc space-y-2 pl-6 text-lg leading-relaxed">
                {section.items.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <div className="mt-12 grid gap-4 sm:grid-cols-2">
          <ChessWidget />
        </div>

        <p className="mt-12 text-sm text-gray-500 dark:text-gray-400">
          Last updated: {LAST_UPDATED}
        </p>
      </div>
    </>
  )
}

export default NowPage

export const Head = () => (
  <SEO
    title="Now"
    description="What Aashutosh is up to right now - work, side projects and writing."
  />
)
