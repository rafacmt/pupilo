import type { Expression } from '@pupilo/components/pupil/reactions'
import type { PupilEvent } from '@pupilo/lib/core/events'
import type { PupilRecord } from '@pupilo/lib/pupils'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AccessibilityInfo, Animated, View } from 'react-native'
import { SvgXml } from 'react-native-svg'
import { useTokens } from '../theme/useTokens'
import { timeline } from './character'
import { pupilSvg } from './markup'

/** The drawn pupil in the theme in use. Decorative: the screen names the pupil in text beside it. */
export function DrawnPupil({ pupil, width, expression }: { pupil: PupilRecord; width: number; expression?: Expression }) {
  const t = useTokens()
  const xml = useMemo(() => pupilSvg(pupil, t, expression), [pupil, t, expression])
  return (
    <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <SvgXml xml={xml} width={width} height={(width * 172) / 128} />
    </View>
  )
}

/** The pupil's face and hop as events come in: `play` replaces whatever it was doing. */
export function useCharacter() {
  const [expression, setExpression] = useState<Expression>('attentive')
  const lift = useRef(new Animated.Value(0)).current
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  const failures = useRef(0)
  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  const play = useCallback(
    (events: PupilEvent[]) => {
      timers.current.forEach(clearTimeout)
      const next = timeline(events, failures.current)
      failures.current = next.failures
      timers.current = next.beats.map((beat) =>
        setTimeout(async () => {
          setExpression(beat.expression)
          if (!beat.hop || (await AccessibilityInfo.isReduceMotionEnabled())) return
          Animated.sequence([
            Animated.timing(lift, { toValue: -12, duration: 140, useNativeDriver: true }),
            Animated.spring(lift, { toValue: 0, friction: 4, useNativeDriver: true }),
          ]).start()
        }, beat.at),
      )
    },
    [lift],
  )
  return { expression, lift, play }
}

/** The pupil drawn by `useCharacter`'s state. */
export function LivePupil({ pupil, width, character }: { pupil: PupilRecord; width: number; character: ReturnType<typeof useCharacter> }) {
  return (
    <Animated.View style={{ transform: [{ translateY: character.lift }] }}>
      <DrawnPupil pupil={pupil} width={width} expression={character.expression} />
    </Animated.View>
  )
}
