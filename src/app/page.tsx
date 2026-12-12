import { pageShell } from '@/utils/styles'

export default function Page() {
  return (
    <main className={pageShell}>
      <h1 className="my-32 font-serif text-[48px]">Auctions</h1>
      <img src="/demo/earthrise.jpg" alt="Earthrise" className="max-w-640 w-full" />
    </main>
  )
}
