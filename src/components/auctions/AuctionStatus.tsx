import { CheckCircle, Clock, Key, Lock } from 'iconoir-react'
import { phaseLabels } from '@/utils/auctions/auctionDisplay'
import type { AuctionPhase } from '@/utils/auctions/readAuctions'

const phaseIcons = { commit: Lock, reveal: Key, finalize: Clock, ended: CheckCircle }
const phaseBackground = {
  commit: 'bg-bidding-wash',
  reveal: 'bg-reveal-wash',
  finalize: 'bg-finalize-wash',
  ended: 'bg-ended-wash',
}
const phaseColor = {
  commit: 'text-bidding',
  reveal: 'text-reveal',
  finalize: 'text-finalize',
  ended: 'text-ended',
}
const phaseMarker = {
  commit: 'before:bg-accent-ink',
  reveal: 'before:bg-[#ad6c2c] dark:before:bg-reveal',
  finalize: 'before:bg-[#368b71] dark:before:bg-finalize',
  ended: 'before:bg-muted',
}

export const phaseHeadingStyles = {
  commit: `${phaseColor.commit} ${phaseMarker.commit}`,
  reveal: `${phaseColor.reveal} ${phaseMarker.reveal}`,
  finalize: `${phaseColor.finalize} ${phaseMarker.finalize}`,
  ended: `${phaseColor.ended} ${phaseMarker.ended}`,
}

export default function AuctionStatus({
  phase,
  compact = false,
}: {
  phase: AuctionPhase
  compact?: boolean
}) {
  const Icon = phaseIcons[phase]
  const style = compact
    ? `gap-7 before:h-2 before:w-10 before:shrink-0 before:content-[''] ${phaseMarker[phase]}`
    : `gap-8 rounded-full px-14 py-8 ${phaseBackground[phase]}`

  return (
    <span
      className={`inline-flex w-fit max-w-full items-center text-[13px] leading-[1.4] font-[650] ${phaseColor[phase]} ${style}`}
    >
      {!compact && <Icon className="shrink-0" width={16} height={16} aria-hidden />}
      {phaseLabels[phase]}
    </span>
  )
}
