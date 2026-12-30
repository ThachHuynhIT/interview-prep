import type { Metadata } from 'next'
import { PageTitle } from '@/components/ui'
import { Progress } from './Progress'

export const metadata: Metadata = { title: 'Tiến độ' }

export default function ProgressPage() {
  return (
    <>
      <PageTitle sub="Chuỗi ngày ôn, chủ đề yếu, lịch ôn sắp tới và mức thuộc.">Tiến độ</PageTitle>
      <Progress />
    </>
  )
}
