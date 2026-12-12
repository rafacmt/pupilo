import type { ReactNode } from 'react'
import { Pressable, Text } from 'react-native'
import { haptic } from '@/haptics'
import { useTokens } from '@/theme/useTokens'

type Kind = 'primary' | 'secondary' | 'danger' | 'ghost'

/** A pill button: at least 44pt tall, a light touch on press, dimmed while disabled. */
export function Button({
  label,
  onPress,
  kind = 'secondary',
  disabled,
  selected,
  icon,
  a11yLabel,
}: {
  /** Empty for an icon-only button, which then needs `a11yLabel`. */
  label: string
  onPress: () => void
  kind?: Kind
  disabled?: boolean
  selected?: boolean
  icon?: ReactNode
  /** What a screen reader says when the label alone does not name the action, as for an icon-only button. */
  a11yLabel?: string
}) {
  const t = useTokens()
  const filled = kind === 'primary' || selected
  const color = filled ? t.onPrimary : kind === 'danger' ? t.danger : t.ink
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={a11yLabel ?? label}
      accessibilityState={{ disabled, selected }}
      disabled={disabled}
      onPress={() => {
        haptic()
        onPress()
      }}
      style={({ pressed }) => ({
        minHeight: t.control,
        paddingHorizontal: t.space4,
        borderRadius: t.radiusFull,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: t.space2,
        backgroundColor: filled ? t.primary : kind === 'ghost' ? 'transparent' : t.subtle,
        opacity: disabled ? 0.4 : pressed ? 0.8 : 1,
      })}
    >
      {icon}
      {label !== '' && <Text style={{ color, fontSize: t.textMd, fontWeight: t.weightSemibold, includeFontPadding: false }}>{label}</Text>}
    </Pressable>
  )
}
