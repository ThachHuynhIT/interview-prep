import type { Metadata } from 'next'
import { PageTitle } from '@/components/ui'
import { Settings } from './Settings'

export const metadata: Metadata = { title: 'Cài đặt' }

export default function SettingsPage() {
  return (
    <>
      <PageTitle>Cài đặt</PageTitle>
      <Settings />
    </>
  )
}
