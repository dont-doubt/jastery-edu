'use client'

import { HalfMoon, SunLight } from 'iconoir-react'
import { useTheme } from 'next-themes'

export default function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme()

  return (
    <button
      type="button"
      className="grid size-42 shrink-0 place-items-center rounded-full text-muted hover:bg-accent-wash hover:text-ink"
      onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
    >
      <span className="dark:hidden">
        <HalfMoon width={20} height={20} aria-hidden />
        <span className="sr-only">Switch to dark mode</span>
      </span>
      <span className="hidden dark:block">
        <SunLight width={20} height={20} aria-hidden />
        <span className="sr-only">Switch to light mode</span>
      </span>
    </button>
  )
}
