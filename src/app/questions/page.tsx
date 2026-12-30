import type { Metadata } from 'next'
import { Suspense } from 'react'
import { Loading, PageTitle } from '@/components/ui'
import { QuestionBank } from './QuestionBank'

export const metadata: Metadata = { title: 'Câu hỏi' }

export default function QuestionsPage() {
  return (
    <>
      <PageTitle sub="Tự trả lời thành tiếng trước, rồi mở “Ý chính cần nói” để so.">Ngân hàng câu hỏi</PageTitle>
      <Suspense fallback={<Loading />}>
        <QuestionBank />
      </Suspense>
    </>
  )
}
