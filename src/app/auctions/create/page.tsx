import type { Metadata } from 'next'
import CreatePage from './page.client'

export const metadata: Metadata = { title: 'Create auction' }

export default function Page() {
  return <CreatePage />
}
