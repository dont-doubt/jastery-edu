import { Plus } from 'iconoir-react'
import Link from 'next/link'
import { pageShell } from '@/utils/styles'
import JasteryLogo from './JasteryLogo'
import ThemeToggle from './ThemeToggle'
import WalletButton from './wallet/WalletButton'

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
        <div className="min-[761px]:order-last">
          <WalletButton showAddress />
        </div>
        <nav
          className="flex flex-wrap items-center gap-18 max-[760px]:gap-8 max-[760px]:w-full max-[760px]:justify-between"
          aria-label="Main navigation"
        >
          <Link
            href="/"
            className="text-[14px] font-semibold underline-offset-4 hover:underline max-[760px]:text-[13px]"
          >
            Auctions
          </Link>
          <Link
            href="/my-auctions"
            className="text-[14px] font-semibold text-muted underline-offset-4 hover:text-ink hover:underline max-[760px]:text-[13px]"
          >
            My auctions
          </Link>
          <Link
            href="/auctions/create"
            className="inline-flex min-h-42 items-center gap-5 text-[14px] font-semibold text-muted underline-offset-4 hover:text-ink hover:underline max-[760px]:text-[13px]"
          >
            <Plus className="shrink-0 max-[760px]:hidden" width={16} height={16} aria-hidden />
            Create auction
          </Link>
        </nav>
      </div>
    </header>
  )
}
