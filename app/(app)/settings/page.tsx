import { Appearance } from '../../../components/preferences/Preferences'

export const metadata = { title: 'Ajustes · Pupilo', robots: { index: false } }

/** Ajustes opens on its first sub-page, "Aparência"; on a phone it is the list of sub-pages. */
export default function SettingsPage() {
  return <Appearance />
}
