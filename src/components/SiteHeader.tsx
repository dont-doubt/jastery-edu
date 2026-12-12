import Link from 'next/link'
import { pageShell } from '@/utils/styles'
import JasteryLogo from './JasteryLogo'
import ThemeToggle from './ThemeToggle'

export default function SiteHeader() {
  return (
    <header className="border-b border-line bg-surface">
      <div
        className={`${pageShell} flex min-h-76 items-center gap-18 max-[760px]:min-h-62 max-[760px]:flex-wrap max-[760px]:gap-8 max-[760px]:py-10 max-[340px]:gap-2`}
      >
        <Link href="/" className="mr-auto shrink-0" aria-label="Jastery home">
          <JasteryLogo />
        </Link>
        <ThemeToggle />
      </div>
    </header>
  )
}
