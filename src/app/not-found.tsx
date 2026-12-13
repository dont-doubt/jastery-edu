import Link from 'next/link'
import { outlineButton, pageShell } from '@/utils/styles'

export default function NotFound() {
  return (
    <main className={`${pageShell} pt-62 pb-80 max-[650px]:pt-34 max-[650px]:pb-50`}>
      <div className="mb-34 max-[650px]:mb-24">
        <h1 className="font-serif text-[clamp(52px,8vw,88px)] leading-[1.1] tracking-[-.045em] wrap-anywhere">
          Auction not found
        </h1>
      </div>
      <Link href="/" className={outlineButton}>
        All auctions
      </Link>
    </main>
  )
}
