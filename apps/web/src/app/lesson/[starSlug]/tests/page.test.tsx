import { StoryAttemptsFaker } from '@stardust/core/lesson/entities/fakers'
import { StarsFaker } from '@stardust/core/space/entities/fakers'

import * as lessonActions from '@/rpc/next-safe-action/lessonActions'
import * as spaceActions from '@/rpc/next-safe-action/spaceActions'
import { LessonPage } from '@/ui/lesson/widgets/pages/Lesson'

import Page from '../page'

jest.mock('@/rpc/next-safe-action/lessonActions', () => ({
  fetchLessonStoryAndQuestions: jest.fn(),
}))

jest.mock('@/rpc/next-safe-action/spaceActions', () => ({
  accessStarPage: jest.fn(),
}))

jest.mock('@/ui/lesson/widgets/pages/Lesson', () => ({
  LessonPage: jest.fn(() => null),
}))

describe('Lesson page', () => {
  const accessStarPage = jest.mocked(spaceActions.accessStarPage) as jest.Mock
  const fetchLesson = jest.mocked(lessonActions.fetchLessonStoryAndQuestions) as jest.Mock
  const star = StarsFaker.fakeDto()
  const planet = { name: 'Trívia', image: 'trivia.jpg', concept: 'Tipos de dados' }
  const lesson = {
    questions: [],
    textsBlocks: [],
    storyAttempt: StoryAttemptsFaker.fakeDto(),
  }
  const params = Promise.resolve({ starSlug: 'tipo-numero' })

  beforeEach(() => {
    jest.clearAllMocks()
    accessStarPage.mockResolvedValue({ data: { star, planet } })
    fetchLesson.mockResolvedValue({ data: lesson })
  })

  it('should render the lesson with the star, its planet and the story', async () => {
    const result = await Page({ params })

    expect(accessStarPage).toHaveBeenCalledWith({ starSlug: 'tipo-numero' })
    expect(fetchLesson).toHaveBeenCalledWith({ starId: star.id })
    expect(result?.type).toBe(LessonPage)
    expect(result?.props).toEqual({
      starId: star.id,
      starName: star.name,
      starNumber: star.number,
      planet,
      questionsDto: lesson.questions,
      textsBlocksDto: lesson.textsBlocks,
      storyAttemptDto: lesson.storyAttempt,
    })
  })

  it('should render nothing when the star is not returned', async () => {
    accessStarPage.mockResolvedValue({ data: undefined })

    expect(await Page({ params })).toBeUndefined()
    expect(fetchLesson).not.toHaveBeenCalled()
  })

  it('should reach the error boundary when the story fails to load', async () => {
    fetchLesson.mockResolvedValue({ serverError: 'Falha ao carregar a tentativa' })

    await expect(Page({ params })).rejects.toThrow('Falha ao carregar a tentativa')
  })

  it('should render nothing when the story is not returned', async () => {
    fetchLesson.mockResolvedValue({ data: undefined })

    expect(await Page({ params })).toBeUndefined()
  })
})
