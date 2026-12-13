export const pageShell =
  'mx-auto w-[min(1120px,calc(100%-80px))] max-[900px]:w-[calc(100%-48px)] max-[650px]:w-[calc(100%-32px)]'

export const detailPageShell = `${pageShell} pt-38 pb-80 max-[650px]:pt-20 max-[650px]:pb-50`

export const backLink =
  'mb-25 inline-flex items-center gap-8 text-[14px] text-muted underline-offset-4 hover:underline max-[650px]:mb-18'

export const emptyPanel =
  'grid justify-items-center gap-8 rounded-xl border border-line bg-surface px-16 py-36 text-center text-ink [&>span]:text-[14px] [&>span]:text-muted [&>svg]:mb-4 [&>svg]:text-muted'

export const buttonBase =
  'inline-flex min-h-42 items-center justify-center gap-8 rounded-lg px-14 py-8 text-[14px] leading-[1.3] font-semibold transition-colors duration-160 motion-reduce:transition-none max-[650px]:px-8 [&_svg]:shrink-0'

export const primaryButton = `${buttonBase} border border-transparent bg-accent text-on-accent enabled:hover:bg-accent-hover`

export const outlineButton = `${buttonBase} border border-line bg-surface hover:border-accent-line hover:bg-accent-wash disabled:hover:border-line disabled:hover:bg-surface`

export const textButton =
  'relative inline-flex w-fit items-center gap-6 py-4 text-[13px] font-semibold text-accent-ink hover:underline'

export const auctionNote =
  'rounded-r-md border-l-2 border-accent-line bg-subtle/60 px-12 py-9 text-[13px] leading-[1.45] wrap-anywhere text-muted'

export const actionPanel = 'grid min-w-0 gap-14 text-[14px]'

export const fieldLabel = 'grid min-w-0 gap-6 text-[14px] font-semibold'

export const amountField =
  'flex min-h-44 w-full items-center gap-8 rounded-lg border border-line bg-surface px-10 text-ink focus-within:outline-2 focus-within:outline-offset-3 focus-within:outline-accent-ink [&_input]:min-w-0 [&_input]:w-full [&_input]:py-10 [&_input]:outline-none [&>span]:font-normal [&>span]:whitespace-nowrap [&>span]:text-muted'
