import { render } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { TaskBankPage } from '../features/bank/TaskBankPage'
import { SubjectDashboard } from '../features/subject/SubjectDashboard'
import { SubjectLayout } from '../features/subject/SubjectLayout'
import { TaskPage } from '../features/task/TaskPage'

export function renderSubject(initialEntry = '/math') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/:subject" element={<SubjectLayout />}>
          <Route index element={<SubjectDashboard />} />
          <Route path="tasks" element={<TaskBankPage />} />
          <Route path="task/:taskId" element={<TaskPage />} />
        </Route>
      </Routes>
    </MemoryRouter>,
  )
}
