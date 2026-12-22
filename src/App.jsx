import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import { ContentProvider } from './content'
import ContentPage from './pages/ContentPage'
import ServicesIndex from './pages/ServicesIndex'

const Styleguide = import.meta.env.DEV ? lazy(() => import('./pages/Styleguide')) : null
const AdminApp = lazy(() => import('./admin/AdminApp'))

function App() {
  return (
    <Routes>
      <Route
        path="/admin/*"
        element={
          <Suspense fallback={null}>
            <AdminApp />
          </Suspense>
        }
      />
      <Route element={<ContentProvider><Layout /></ContentProvider>}>
        <Route path="/services" element={<ServicesIndex />} />
        {Styleguide && (
          <Route
            path="/styleguide"
            element={
              <Suspense fallback={null}>
                <Styleguide />
              </Suspense>
            }
          />
        )}
        <Route path="*" element={<ContentPage />} />
      </Route>
    </Routes>
  )
}

export default App
