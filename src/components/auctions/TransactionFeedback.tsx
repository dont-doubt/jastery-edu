'use client'

import ErrorNotice from '@/components/ErrorNotice'
import type { useTransaction } from '@/utils/auctions/useTransaction'

export default function TransactionFeedback({
  transaction,
}: {
  transaction: ReturnType<typeof useTransaction>
}) {
  if (!transaction.error) return null
  return <ErrorNotice message={transaction.error} onDismiss={transaction.dismissError} />
}
