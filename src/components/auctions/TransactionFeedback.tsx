'use client'

import ErrorNotice from '@/components/ErrorNotice'
import type { useTransaction } from '@/utils/auctions/useTransaction'
import { textButton } from '@/utils/styles'

export default function TransactionFeedback({
  transaction,
}: {
  transaction: ReturnType<typeof useTransaction>
}) {
  const { busy, result, record, recheck, dismissError, canStopTracking } = transaction

  if (record?.status === 'broadcast') {
    return (
      <>
        <p className="text-[13px] wrap-anywhere text-muted" role="status">
          {busy === 'checking'
            ? 'Waiting for confirmation'
            : canStopTracking
              ? 'Transaction not found. Stopping tracking won’t cancel it'
              : 'Still waiting for confirmation'}
          <code className="mt-4 block">{record.hash}</code>
        </p>
        {!busy && (
          <div className="flex flex-wrap gap-x-14 gap-y-4">
            <button type="button" className={textButton} onClick={() => void recheck()}>
              Check confirmation
            </button>
            {canStopTracking && (
              <button type="button" className={textButton} onClick={() => void recheck('stop')}>
                Stop tracking
              </button>
            )}
          </div>
        )}
      </>
    )
  }

  if (result?.message) {
    return <ErrorNotice message={result.message} onDismiss={dismissError} />
  }

  return null
}
