import { WarningCircle, Xmark } from 'iconoir-react'

export default function ErrorNotice({
  message,
  onDismiss,
  onRetry,
  floating = false,
}: {
  message: string
  onDismiss?: () => void
  onRetry?: () => void
  floating?: boolean
}) {
  return (
    <div
      className={`flex min-w-0 items-start gap-8 rounded-lg px-10 py-8 text-[14px] text-error ${
        floating
          ? 'absolute top-[calc(100%+10px)] right-0 z-10 w-[min(260px,70vw)] bg-error-wash shadow-sm'
          : 'bg-error-wash'
      }`}
    >
      <WarningCircle className="mt-2 shrink-0" width={17} height={17} aria-hidden />
      <p className="min-w-0 flex-1 wrap-anywhere" role="alert">
        {message}
      </p>
      {onRetry && (
        <button
          type="button"
          className="shrink-0 font-semibold underline underline-offset-3"
          onClick={onRetry}
        >
          Retry
        </button>
      )}
      {onDismiss && (
        <button
          type="button"
          className="-my-4 -mr-4 grid size-30 shrink-0 place-items-center rounded hover:bg-error/10"
          aria-label="Dismiss error"
          onClick={onDismiss}
        >
          <Xmark width={16} height={16} aria-hidden />
        </button>
      )}
    </div>
  )
}
