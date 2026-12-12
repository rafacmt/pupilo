import { type ComponentProps, type ReactNode, useId } from 'react'
import styles from './Field.module.css'

type FieldProps = { label: string; hideLabel?: boolean; hint?: ReactNode; error?: string } & (
  | ({ multiline?: false } & ComponentProps<'input'>)
  | ({ multiline: true } & ComponentProps<'textarea'>)
)

/**
 * A text field: a `<label>` tied to a one-line input or, with `multiline`, a textarea, then an optional hint and error.
 * Use it for every typed field; the caller's CSS lays it out, since it renders no wrapper, only the label, the control, the hint and the error.
 * Accessibility: a real label names the control (1.3.1, 2.5.3); hint and error are tied by `aria-describedby`, and an error sets `aria-invalid` and is written as text (3.3.1); `autoComplete` passes through (1.3.5).
 * `hideLabel` hides the label from the screen only, for fields whose design shows no label; `aria-describedby` from the caller is kept and the hint and error are added to it.
 * Label, hint and error arrive translated, and none of them may reveal a correct answer or an exam criterion.
 */
export function Field({ label, hideLabel, hint, error, multiline, id, 'aria-describedby': describedBy, ...rest }: FieldProps) {
  const own = useId()
  const control = id ?? own
  const hintId = hint ? `${control}-hint` : undefined
  const errorId = error ? `${control}-error` : undefined
  const tied = {
    id: control,
    'aria-describedby': [describedBy, hintId, errorId].filter(Boolean).join(' ') || undefined,
    'aria-invalid': error ? true : undefined,
  }
  return (
    <>
      <label htmlFor={control} className={hideLabel ? styles.hidden : undefined}>
        {label}
      </label>
      {multiline ? <textarea {...(rest as ComponentProps<'textarea'>)} {...tied} /> : <input {...(rest as ComponentProps<'input'>)} {...tied} />}
      {hint && (
        <span id={hintId} className="muted small">
          {hint}
        </span>
      )}
      {error && (
        <span id={errorId} className="small">
          {error}
        </span>
      )}
    </>
  )
}
