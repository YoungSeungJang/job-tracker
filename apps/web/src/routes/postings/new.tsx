import { createFileRoute } from '@tanstack/react-router'
import { useDocumentTitle } from '@/hooks/use-document-title'
import { useCreatePosting } from '@/hooks/use-create-posting'
import { PostingForm } from '@/views/PostingForm'

export const Route = createFileRoute('/postings/new')({
  component: NewPostingPage,
})

/** 주소로 바로 들어온 공고 등록. 지원 현황의 등록 드로어와 같은 폼과 후처리를 쓴다. */
function NewPostingPage() {
  useDocumentTitle('공고 등록')
  const createPosting = useCreatePosting()

  return <PostingForm mode="new" cancelLink={{ to: '/workspace' }} onSubmit={(values) => createPosting(values)} />
}
