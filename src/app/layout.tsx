import type { Metadata } from 'next'
import { ThemeProvider } from 'next-themes'
import type { ReactNode } from 'react'
import '@fontsource-variable/national-park'
import SiteHeader from '@/components/SiteHeader'
import WalletProvider from '@/components/wallet/WalletProvider'
import './globals.css'

export const metadata: Metadata = {
  title: { default: 'Auctions | Jastery', template: '%s | Jastery' },
  description: 'Sealed-bid auctions for digital art.',
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-w-280 bg-paper font-sans leading-normal text-ink lining-nums">
        <ThemeProvider attribute="class" defaultTheme="system" disableTransitionOnChange>
          <WalletProvider>
            <SiteHeader />
            {children}
          </WalletProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
