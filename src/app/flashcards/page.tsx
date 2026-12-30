import type { Metadata } from 'next'
import { PageTitle } from '@/components/ui'
import { Flashcards } from './Flashcards'

export const metadata: Metadata = { title: 'Flashcard' }

export default function FlashcardsPage() {
  return (
    <>
      <PageTitle sub="Lặp lại ngắt quãng theo SM-2: thẻ nhớ tốt sẽ giãn lịch, thẻ quên sẽ quay lại sớm.">Flashcard</PageTitle>
      <Flashcards />
    </>
  )
}
