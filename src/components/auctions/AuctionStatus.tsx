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
export default function AuctionStatus({ phase }: { phase: AuctionPhase }) {
  const Icon = phaseIcons[phase]
  const style = `gap-8 rounded-full px-14 py-8 ${phaseBackground[phase]}`

  return (
    <span
      className={`inline-flex w-fit max-w-full items-center text-[13px] leading-[1.4] font-[650] ${phaseColor[phase]} ${style}`}
    >
      <Icon className="shrink-0" width={16} height={16} aria-hidden />
      {phaseLabels[phase]}
    </span>
  )
}
