import { Pressable, Text, View } from 'react-native'
import { haptic } from '@/haptics'
import { useTokens } from '@/theme/useTokens'

/** A row of mutually exclusive options, each at least 44pt tall: a segmented control. `label` names the group. */
export function Choice<V extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: V
  options: { value: V; label: string }[]
  onChange: (value: V) => void
}) {
  const t = useTokens()
  return (
    <View style={{ gap: t.space2 }} accessibilityRole="radiogroup" accessibilityLabel={label}>
      <Text style={{ color: t.ink, fontSize: t.textMd, fontWeight: t.weightSemibold }}>{label}</Text>
      <View style={{ flexDirection: 'row', gap: t.space1, padding: t.space1, borderRadius: t.radiusFull, backgroundColor: t.subtle }}>
        {options.map((o) => {
          const on = o.value === value
          return (
            <Pressable
              key={o.value}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              onPress={() => {
                haptic('selection')
                onChange(o.value)
              }}
              style={{
                flex: 1,
                minHeight: t.control,
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: t.radiusFull,
                backgroundColor: on ? t.surface : 'transparent',
              }}
            >
              <Text style={{ color: on ? t.ink : t.muted, fontSize: t.textMd, fontWeight: t.weightMedium }}>{o.label}</Text>
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}
