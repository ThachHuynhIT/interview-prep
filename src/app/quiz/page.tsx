import type { Metadata } from 'next'
import { Suspense } from 'react'
import { Loading, PageTitle } from '@/components/ui'
import { Quiz } from './Quiz'

export const metadata: Metadata = { title: 'Trắc nghiệm' }

export default function QuizPage() {
  return (
    <>
      <PageTitle sub="Chọn đáp án, xem giải thích ngay. Kết quả được tính vào trang Tiến độ.">Trắc nghiệm</PageTitle>
      <Suspense fallback={<Loading />}>
        <Quiz />
      </Suspense>
    </>
  )
}
