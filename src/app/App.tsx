import { RouterProvider } from 'react-router-dom'
import { AppServicesProvider } from './AppServicesProvider'
import { router } from './router'

export default function App() {
  return (
    <AppServicesProvider>
      <RouterProvider router={router} />
    </AppServicesProvider>
  )
}
