import { SYMBOL_VIEWBOX, SYMBOLS, type SymbolName } from './symbols'

/** One of the app's icons, a Material Symbol Rounded from `symbols.ts`, filled in the text colour (never stroked); CSS sets its size. */
export function Icon({ name, className }: { name: SymbolName; className?: string }) {
  return (
    <svg className={className} viewBox={SYMBOL_VIEWBOX} aria-hidden="true">
      <path d={SYMBOLS[name]} fill="currentColor" stroke="none" />
    </svg>
  )
}
