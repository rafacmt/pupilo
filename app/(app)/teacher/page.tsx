import { Page } from '../../../components/shell/Page'
import { ClassExam } from '../../../components/teacher/ClassExam'

export const metadata = { title: 'Turma · Pupilo' }

export default function TeacherPage() {
  return (
    <Page title="Turma" line="Uma prova para a turma inteira, por link, sem conta.">
      <ClassExam />
    </Page>
  )
}
