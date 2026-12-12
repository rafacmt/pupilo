import { DemoTeacher } from '../../../components/escola/DemoTeacher'
import { Localized } from '../../../components/shell/Localized'
import { Page } from '../../../components/shell/Page'
import { ClassExam } from '../../../components/teacher/ClassExam'

export const metadata = { title: 'Turma · Pupilo' }

export default function TeacherPage() {
  return (
    <Page
      title={{ pt: 'Turma', en: 'Class' }}
      line={<Localized pt="Uma prova para a turma inteira, por link, sem conta." en="One exam for the whole class, by link, with no account." />}
    >
      <DemoTeacher />
      <ClassExam />
    </Page>
  )
}
