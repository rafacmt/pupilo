import type { Metadata } from 'next'
import { Landing } from '../../components/site/Landing'

const title = 'Pupilo: a student that only knows what you taught it'
const description =
  'You teach a virtual student in your own words. Everything it knows is a notebook you can open and read, and three specialists test what it learned. Coming soon.'

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description, type: 'website', locale: 'en_US', siteName: 'Pupilo' },
  twitter: { card: 'summary_large_image', title, description },
}

export default function Site() {
  return <Landing />
}
