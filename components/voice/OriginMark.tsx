import { ORIGIN_LABEL, type Origin } from '../../lib/origin'
import { Icon, type IconName } from '../icon/Icon'
import styles from './OriginMark.module.css'

const ICONS: Record<Origin, IconName> = { spoken: 'mic', typed: 'keyboard', pasted: 'content_paste' }

/** The small mark that says how a fact was taught: spoken, typed or pasted. With `label`, the word sits beside it. */
export function OriginMark({ how, label = false }: { how: Origin; label?: boolean }) {
  return (
    <span className={styles.mark}>
      <Icon name={ICONS[how]} label={label ? undefined : ORIGIN_LABEL[how]} />
      {label && <span>{ORIGIN_LABEL[how]}</span>}
    </span>
  )
}
