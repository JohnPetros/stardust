import * as lessonActions from '@/rpc/next-safe-action/lessonActions'
import { EndingPage } from '@/ui/lesson/widgets/pages/Ending'
import Page from '../page'

jest.mock('@/rpc/next-safe-action/lessonActions', () => ({
  accessEndingPage: jest.fn(),
}))

jest.mock('@/ui/lesson/widgets/pages/Ending', () => ({
  EndingPage: jest.fn(() => null),
}))

describe('Ending Page', () => {
  const accessEndingPage = lessonActions.accessEndingPage as unknown as jest.Mock

  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('should pass the closing video of the catalog to the ending page', async () => {
    accessEndingPage.mockResolvedValue({ data: { closingVideo: 'closing.mp4' } })

    const page = await Page()

    expect(accessEndingPage).toHaveBeenCalled()
    expect(page.type).toBe(EndingPage)
    expect(page.props).toEqual({ closingVideo: 'closing.mp4' })
  })

  it('should go on without a video when the action fails', async () => {
    accessEndingPage.mockResolvedValue({ serverError: 'Erro interno do servidor.' })

    const page = await Page()

    expect(page.type).toBe(EndingPage)
    expect(page.props).toEqual({ closingVideo: null })
  })
})
