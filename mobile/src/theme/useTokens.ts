import { useColorScheme } from 'react-native'
import { usePreferences } from '../store'
import { type Tokens, tokens } from './tokens'

/** The design tokens of the theme in use: the one picked in Ajustes, or the device's. */
export function useTokens(): Tokens {
  const [{ theme }] = usePreferences()
  const system = useColorScheme() === 'dark' ? 'dark' : 'light'
  return tokens[theme === 'system' ? system : theme]
}
