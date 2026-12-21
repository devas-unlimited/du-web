import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import BlogIndex from './pages/BlogIndex'
import ContentPage from './pages/ContentPage'
import ServicesIndex from './pages/ServicesIndex'

const Styleguide = import.meta.env.DEV ? lazy(() => import('./pages/Styleguide')) : null

function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/blog" element={<BlogIndex />} />
        <Route path="/category/blog" element={<BlogIndex />} />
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
