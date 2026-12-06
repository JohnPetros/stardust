import { SelectionQuestionsFaker } from '../../entities/fakers'
import { LessonProgress } from '../LessonProgress'
import { Quiz } from '../Quiz'
import { Story } from '../Story'

describe('Lesson Progress Structure', () => {
  const makeStory = (chunksCount: number) =>
    Story.create(Array.from({ length: chunksCount }, (_, index) => `chunk ${index}`))

  const makeQuiz = (questionsCount: number) =>
    Quiz.create(
      Array.from({ length: questionsCount }, () => SelectionQuestionsFaker.fakeDto()),
    )

  it('should give the story and the quiz half of the progress each', () => {
    const story = makeStory(4)
    const quiz = makeQuiz(2)

    expect(LessonProgress.create(story, quiz).value).toBe(12.5)
    expect(LessonProgress.create(story.nextChunk(), quiz.nextQuestion()).value).toBe(50)
  })

  it('should give the whole progress to the story when there are no questions', () => {
    const story = makeStory(2)
    const quiz = makeQuiz(0)

    expect(LessonProgress.create(story, quiz).value).toBe(50)
    expect(LessonProgress.create(story.nextChunk(), quiz).value).toBe(100)
  })

  it('should give the whole progress to the quiz when there is no story', () => {
    const story = makeStory(0)
    const quiz = makeQuiz(2)

    expect(LessonProgress.create(story, quiz).value).toBe(0)
    expect(LessonProgress.create(story, quiz.nextQuestion()).value).toBe(50)
  })

  it('should be zero when there is neither a story nor questions', () => {
    expect(LessonProgress.create(makeStory(0), makeQuiz(0)).value).toBe(0)
  })
})
