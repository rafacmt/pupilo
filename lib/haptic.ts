/** A light tap on devices that vibrate. It does nothing elsewhere. */
export const tap = () => {
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) navigator.vibrate(10)
}
