import { NavArrowDown } from 'iconoir-react'
import { useCallback } from 'react'
import { formatEther } from 'viem'
import ErrorNotice from '@/components/ErrorNotice'
import Loading from '@/components/Loading'
import { formatAddress, formatAuctionTime, localAuctionTime } from '@/utils/auctions/auctionDisplay'
import type { Auction } from '@/utils/auctions/readAuctions'
import { readAuctionActivity } from '@/utils/auctions/readAuctionActivity'
import { useAuctionQuery } from '@/utils/auctions/useAuctionQuery'

export default function AuctionActivity({ auction }: { auction: Auction }) {
  const { id } = auction
  const load = useCallback(() => readAuctionActivity(id), [id])
  const { data, error, refresh } = useAuctionQuery(load, true)

  return (
    <section className="mt-38 grid gap-12 max-[650px]:mt-24" aria-labelledby="activity-title">
      <h2 id="activity-title" className="font-serif text-[24px] leading-[1.2] font-normal">
        Activity
      </h2>
      {error && <ErrorNotice message={error} onRetry={refresh} />}
      {!data && !error && <Loading onRetry={refresh} label="Loading activity" />}
      {data?.length === 0 && !error && <p className="text-[14px] text-muted">No activity yet</p>}
      {!!data?.length && (
        <ol className="min-w-0 divide-y divide-line border-y border-line">
          {data.map(({ label, role, account, amount, timestamp, hash, logIndex, blockNumber }) => (
            <li key={`${hash}:${logIndex}`}>
              <details className="group">
                <summary className="grid cursor-pointer list-none grid-cols-[minmax(0,1fr)_auto] items-center gap-x-14 gap-y-3 py-12 text-[14px] hover:text-accent-ink min-[651px]:grid-cols-[minmax(0,1fr)_auto_auto] [&::-webkit-details-marker]:hidden">
                  <span className="flex flex-wrap items-baseline gap-x-12 gap-y-2 wrap-anywhere">
                    <span className="font-semibold">{label}</span>
                    {account && <span className="text-muted">{formatAddress(account)}</span>}
                    {amount !== undefined && <strong>{formatEther(amount)} ETH</strong>}
                  </span>
                  <time
                    className="text-[13px] text-muted tabular-nums"
                    dateTime={localAuctionTime(timestamp, auction).toISOString()}
                    title={`Block timestamp: ${timestamp}`}
                  >
                    {formatAuctionTime(localAuctionTime(timestamp, auction))}
                  </time>
                  <NavArrowDown
                    className="text-muted transition-transform group-open:rotate-180 motion-reduce:transition-none max-[650px]:col-start-2 max-[650px]:row-span-2 max-[650px]:row-start-1"
                    width={16}
                    height={16}
                    aria-hidden
                  />
                </summary>
                <dl className="mb-12 grid grid-cols-[auto_minmax(0,1fr)] gap-x-12 gap-y-5 rounded-lg bg-surface p-12 text-[13px] wrap-anywhere [&_dt]:text-muted">
                  {account && (
                    <>
                      <dt>{role}</dt>
                      <dd>
                        <code>{account}</code>
                      </dd>
                    </>
                  )}
                  <dt>Transaction</dt>
                  <dd>
                    <code>{hash}</code>
                  </dd>
                  <dt>Block</dt>
                  <dd>{blockNumber.toString()}</dd>
                </dl>
              </details>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
