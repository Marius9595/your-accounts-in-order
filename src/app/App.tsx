import { RouterProvider } from 'react-router-dom'
import { ServicesProvider } from './ServicesContext'
import { router } from './router'

export default function App() {
  return (
    <ServicesProvider>
      <RouterProvider router={router} />
    </ServicesProvider>
  )
}
