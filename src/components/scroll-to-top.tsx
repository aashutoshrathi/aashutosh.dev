import React, { useEffect, useState } from "react"

import { FaArrowUp } from "react-icons/fa"

import { shouldReduceMotion } from "@utils"

const ScrollToTop = () => {
  const [isVisible, setIsVisible] = useState(false)

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: shouldReduceMotion() ? "auto" : "smooth",
    })
  }

  useEffect(() => {
    let frame = 0

    /* One state update per frame at most, and only when the answer changes */
    const toggleVisibility = () => {
      if (frame) return
      frame = requestAnimationFrame(() => {
        frame = 0
        setIsVisible(window.scrollY > 300)
      })
    }

    window.addEventListener("scroll", toggleVisibility, { passive: true })
    toggleVisibility()

    return () => {
      window.removeEventListener("scroll", toggleVisibility)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [])

  return (
    <div className="fixed bottom-4 right-4">
      {isVisible && (
        <button
          onClick={scrollToTop}
          className="rounded-full bg-gray-800 p-4 text-white shadow-lg hover:bg-gray-700 focus:outline-none sm:p-3">
          <FaArrowUp />
        </button>
      )}
    </div>
  )
}

export default ScrollToTop
