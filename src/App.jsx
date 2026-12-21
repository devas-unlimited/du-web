import { Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import BlogIndex from './pages/BlogIndex'
import ContentPage from './pages/ContentPage'

function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/blog" element={<BlogIndex />} />
        <Route path="/category/blog" element={<BlogIndex />} />
        <Route path="*" element={<ContentPage />} />
      </Route>
    </Routes>
  )
}

export default App
