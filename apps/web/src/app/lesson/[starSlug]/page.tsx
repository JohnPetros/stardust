import type { NextParams } from '@/rpc/next/types'
import { LessonPage } from '@/ui/lesson/widgets/pages/Lesson'
import * as lessonActions from '@/rpc/next-safe-action/lessonActions'
import * as spaceActions from '@/rpc/next-safe-action/spaceActions'

const Page = async ({ params }: NextParams<'starSlug'>) => {
  const { starSlug } = await params
  const spaceResponse = await spaceActions.accessStarPage({
    starSlug,
  })
  const access = spaceResponse?.data
  if (!access?.star.id) return

  const lessonResponse = await lessonActions.fetchLessonStoryAndQuestions({
    starId: access.star.id,
  })
  // `next-safe-action` turns a throw into `serverError`; without this the page is blank.
  if (lessonResponse?.serverError) throw new Error(lessonResponse.serverError)
  if (!lessonResponse?.data) return

  return (
    <LessonPage
      starId={access.star.id}
      starName={access.star.name}
      starNumber={access.star.number}
      planet={access.planet}
      questionsDto={lessonResponse.data.questions}
      textsBlocksDto={lessonResponse.data.textsBlocks}
      storyAttemptDto={lessonResponse.data.storyAttempt}
    />
  )
}

export default Page
