'use client'

import { useState, type FormEvent } from 'react'
import { Download, Key, Lock, Upload } from 'iconoir-react'
import { encodeFunctionData, formatEther, parseEther, type Address, type Hex } from 'viem'
import ErrorNotice from '@/components/ErrorNotice'
import {
  buildBidSecret,
  hashBidSecret,
  loadBidSecret,
  parseBidSecret,
  saveBidSecret,
  type BidSecret,
} from '@/utils/auctions/bidSecret'
import { getAuctionContract } from '@/utils/auctions/contracts'
import { useTransaction } from '@/utils/auctions/useTransaction'
import { sendContractTransaction } from '@/utils/auctions/wallet'
import type { AuctionDetails, AuctionPhase } from '@/utils/auctions/readAuctions'
import {
  actionPanel,
  amountField,
  auctionNote,
  fieldLabel,
  primaryButton,
  textButton,
} from '@/utils/styles'
import TransactionFeedback from './TransactionFeedback'

function parseBidAmount(value: string) {
  const input = value.trim()
  if (!/^(?:\d{1,60}(?:\.\d{1,18})?|\.\d{1,18})$/.test(input)) return null
  const amount = parseEther(input)
  return amount < 1n << 256n ? amount : null
}

function downloadBackup(id: bigint, secret: BidSecret) {
  const file = new Blob([JSON.stringify(secret, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = `jastery-bid-${id}.json`
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function SavedBid({
  details,
  phase,
  account,
  commitment,
  transaction,
}: {
  details: AuctionDetails
  phase: AuctionPhase
  account: Address
  commitment: Hex
  transaction: ReturnType<typeof useTransaction>
}) {
  const id = details.auction.id
  const [secret, setSecret] = useState(() => loadBidSecret(id, account, commitment))
  const [importError, setImportError] = useState<string>()
  const [temporary, setTemporary] = useState(false)
  const { run, blocked, busy } = transaction
  const matchingSecret = secret && hashBidSecret(id, account, secret) === commitment ? secret : null
  const validSecret =
    matchingSecret && BigInt(matchingSecret.amount) >= details.bond ? matchingSecret : null
  const topUp = validSecret ? BigInt(validSecret.amount) - details.bond : undefined
  const canPay = topUp !== undefined && (details.balance ?? 0n) > topUp

  async function importBackup(file: File) {
    setImportError(undefined)
    try {
      if (file.size > 4096) throw new Error('This file is not a Jastery bid backup')
      const backup = parseBidSecret(await file.text())
      if (hashBidSecret(id, account, backup) !== commitment) {
        throw new Error('This backup does not match your sealed bid')
      }
      setSecret(backup)
      try {
        saveBidSecret(id, account, commitment, backup)
      } catch {
        setTemporary(true)
      }
    } catch (cause) {
      setImportError(cause instanceof Error ? cause.message : 'The backup could not be opened')
    }
  }

  return (
    <div className={actionPanel}>
      <div className="grid min-w-0 gap-12 rounded-xl border border-line bg-surface p-14">
        <div className="grid gap-4">
          <h2 className="flex items-center gap-8 font-semibold">
            <Lock className="shrink-0 text-accent-ink" width={17} height={17} aria-hidden />
            Your sealed bid
          </h2>
          {validSecret && topUp !== undefined ? (
            <>
              <p className="text-[24px] leading-[1.25] font-semibold wrap-anywhere">
                {formatEther(BigInt(validSecret.amount))} ETH
              </p>
              <p className="text-[13px] text-muted">Hidden until you reveal</p>
              <div className="mt-4 flex flex-wrap justify-between gap-x-12 gap-y-2">
                <span className="text-muted">
                  {phase === 'commit' ? 'Due at reveal' : 'Due now'}
                </span>
                <span className="font-semibold wrap-anywhere">{formatEther(topUp)} ETH</span>
              </div>
            </>
          ) : (
            <p className="text-muted">Restore your backup to reveal this bid</p>
          )}
        </div>
        <div className="grid gap-6 border-t border-line pt-10">
          <p className="text-[13px] font-semibold">Public on-chain</p>
          <dl className="grid gap-6">
            <div className="flex flex-wrap justify-between gap-x-12 gap-y-2">
              <dt className="text-muted">Bond paid</dt>
              <dd className="wrap-anywhere">{formatEther(details.bond)} ETH</dd>
            </div>
            <div className="grid gap-3">
              <dt className="text-muted">Commitment hash</dt>
              <dd className="font-mono text-[12px] wrap-anywhere select-all">{commitment}</dd>
            </div>
          </dl>
        </div>
      </div>
      {phase === 'reveal' && validSecret && topUp !== undefined && (
        <>
          {!canPay && <ErrorNotice message="Add ETH to cover the balance and gas" />}
          <button
            type="button"
            className={`${primaryButton} h-46 w-full`}
            disabled={blocked || !canPay}
            onClick={() =>
              void run(async () => {
                const { address, abi } = getAuctionContract()
                const data = encodeFunctionData({
                  abi,
                  functionName: 'revealBid',
                  args: [id, BigInt(validSecret.amount), validSecret.salt],
                })
                return sendContractTransaction(account, address, data, topUp)
              })
            }
          >
            <Key width={17} height={17} aria-hidden />
            {busy === 'sending' ? 'Confirm in wallet' : 'Reveal bid'}
          </button>
        </>
      )}
      <div className="flex flex-wrap items-center gap-14">
        {validSecret && (
          <button
            className={textButton}
            type="button"
            onClick={() => downloadBackup(id, validSecret)}
          >
            <Download width={16} height={16} aria-hidden /> Download backup
          </button>
        )}
        {!validSecret && (
          <label
            className={`${textButton} focus-within:outline-2 focus-within:outline-offset-4 focus-within:outline-accent-ink`}
          >
            <Upload width={16} height={16} aria-hidden /> Restore backup
            <input
              type="file"
              className="absolute inset-0 w-full cursor-pointer opacity-0"
              accept=".json,application/json"
              aria-label="Restore bid backup"
              onChange={(event) => {
                const file = event.target.files?.[0]
                event.target.value = ''
                if (file) void importBackup(file)
              }}
            />
          </label>
        )}
      </div>
      {temporary && (
        <p role="status" className="text-[13px] text-muted">
          Keep the backup file. You’ll need it again if you leave this page
        </p>
      )}
      {importError && (
        <ErrorNotice message={importError} onDismiss={() => setImportError(undefined)} />
      )}
      <TransactionFeedback transaction={transaction} />
    </div>
  )
}

export default function BidActions({
  details,
  phase,
  account,
  refresh,
}: {
  details: AuctionDetails
  phase: AuctionPhase
  account: Address
  refresh: () => void
}) {
  const [value, setValue] = useState('')
  const id = details.auction.id
  const transaction = useTransaction({ account, scope: `lot:${id}`, onConfirmed: refresh })
  const { run, blocked, busy, dismissError, record } = transaction

  if (details.bid?.amount) {
    return (
      <div className={actionPanel}>
        <p>Your revealed bid is {formatEther(details.bid.amount)} ETH</p>
        <TransactionFeedback transaction={transaction} />
      </div>
    )
  }
  if (details.bid && details.bid.commitOrder > 0n) {
    return (
      <SavedBid
        key={`${id}:${account}:${details.bid.commitment}`}
        details={details}
        phase={phase}
        account={account}
        commitment={details.bid.commitment}
        transaction={transaction}
      />
    )
  }
  if (phase === 'reveal') {
    return (
      <div className={actionPanel}>
        {record?.status !== 'broadcast' && <p>You didn’t bid on this lot</p>}
        <TransactionFeedback transaction={transaction} />
      </div>
    )
  }

  const canPay = (details.balance ?? 0n) > details.bond
  const amount = parseBidAmount(value)
  const topUp = amount !== null && amount >= details.bond ? amount - details.bond : null

  async function placeBid(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    await run(async () => {
      if (amount === null) throw new Error('Enter a valid ETH amount with up to 18 decimal places')
      if (amount < details.bond) throw new Error(`Bid at least ${formatEther(details.bond)} ETH`)

      const { address, abi } = getAuctionContract()
      const secret = buildBidSecret(amount)
      const commitment = hashBidSecret(id, account, secret)
      const data = encodeFunctionData({ abi, functionName: 'commitBid', args: [id, commitment] })
      saveBidSecret(id, account, commitment, secret)
      const broadcast = await sendContractTransaction(account, address, data, details.bond)
      setValue('')
      return broadcast
    })
  }

  return (
    <form className={actionPanel} onSubmit={(event) => void placeBid(event)}>
      <label className={fieldLabel}>
        <span>Your bid</span>
        <span className={amountField}>
          <input
            required
            inputMode="decimal"
            value={value}
            disabled={blocked}
            onChange={(event) => {
              setValue(event.target.value)
              dismissError()
            }}
          />
          <span>ETH</span>
        </span>
      </label>
      <div className={`${auctionNote} grid gap-3`}>
        <p className="text-ink">
          {formatEther(details.bond)} ETH bond now
          {topUp === null
            ? ', balance due at reveal'
            : topUp === 0n
              ? ', no extra payment at reveal'
              : `, ${formatEther(topUp)} ETH due at reveal`}
        </p>
        <p>You lose the bond if you miss the reveal deadline</p>
      </div>
      {canPay && amount !== null && topUp !== null && (details.balance ?? 0n) <= amount && (
        <ErrorNotice message="Add ETH before you reveal to cover the remaining balance and gas" />
      )}
      {!canPay && <ErrorNotice message="Add ETH to cover the bond and gas" />}
      <button
        className={`${primaryButton} h-46 w-full`}
        disabled={blocked || !canPay}
        type="submit"
      >
        {busy === 'sending' ? 'Confirm in wallet' : 'Place sealed bid'}
      </button>
      <TransactionFeedback transaction={transaction} />
    </form>
  )
}
