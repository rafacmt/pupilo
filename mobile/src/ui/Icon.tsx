import Svg, { Path } from 'react-native-svg'
import { SYMBOL_VIEWBOX, SYMBOLS, type SymbolName } from './symbols'

/** One of the app's icons, the same Material Symbol Rounded the web draws (`symbols.ts`, copied from the old web app), filled in `color`. */
export function Icon({ name, color, size = 20 }: { name: SymbolName; color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox={SYMBOL_VIEWBOX} accessible={false}>
      <Path d={SYMBOLS[name]} fill={color} />
    </Svg>
  )
}
