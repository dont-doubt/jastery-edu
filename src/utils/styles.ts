export const pageShell =
  'mx-auto w-[min(1120px,calc(100%-80px))] max-[900px]:w-[calc(100%-48px)] max-[650px]:w-[calc(100%-32px)]'

export const buttonBase =
  'inline-flex min-h-42 items-center justify-center gap-8 rounded-lg px-14 py-8 text-[14px] leading-[1.3] font-semibold transition-colors duration-160 motion-reduce:transition-none max-[650px]:px-8 [&_svg]:shrink-0'

export const primaryButton = `${buttonBase} border border-transparent bg-accent text-on-accent enabled:hover:bg-accent-hover`

export const outlineButton = `${buttonBase} border border-line bg-surface hover:border-accent-line hover:bg-accent-wash disabled:hover:border-line disabled:hover:bg-surface`

export const textButton =
  'relative inline-flex w-fit items-center gap-6 py-4 text-[13px] font-semibold text-accent-ink hover:underline'
