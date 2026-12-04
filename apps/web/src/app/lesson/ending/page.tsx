import * as lessonActions from '@/rpc/next-safe-action/lessonActions'
import { EndingPage } from '@/ui/lesson/widgets/pages/Ending'

export default async function Ending() {
  const response = await lessonActions.accessEndingPage()

  return <EndingPage closingVideo={response?.data?.closingVideo ?? null} />
}
