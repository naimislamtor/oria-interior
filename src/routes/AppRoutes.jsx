import { Routes, Route, Navigate } from 'react-router-dom'
import MainLayout from '../layouts/MainLayout'
import Home from '../pages/Home'
import About from '../pages/About'
import Services from '../pages/Services'
import ServiceDetail from '../pages/ServiceDetail'
import Maintenance from '../pages/Maintenance'
import Projects from '../pages/Projects'
import ProjectDetail from '../pages/ProjectDetail'
import Gallery from '../pages/Gallery'
import Blog from '../pages/Blog'
import BlogDetail from '../pages/BlogDetail'
import FAQ from '../pages/FAQ'
import Contact from '../pages/Contact'
import Appointment from '../pages/Appointment'
import QuoteRequest from '../pages/QuoteRequest'
import Consultation from '../pages/Consultation'

import AdminLogin from '../pages/admin/AdminLogin'
import AdminDashboard from '../pages/admin/AdminDashboard'
import AdminInquiries from '../pages/admin/AdminInquiries'
import AdminProjects from '../pages/admin/AdminProjects'
import AdminProjectEditor from '../pages/admin/AdminProjectEditor'
import AdminBlog from '../pages/admin/AdminBlog'
import AdminTeam from '../pages/admin/AdminTeam'
import AdminLeads from '../pages/admin/AdminLeads'
import AdminKnowledge from '../pages/admin/AdminKnowledge'
import AdminGallery from '../pages/admin/AdminGallery'
import AdminMedia from '../pages/admin/AdminMedia'
import AdminLayout from '../components/admin/AdminLayout'
import ProtectedRoute from '../components/admin/ProtectedRoute'

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<MainLayout />}>
        <Route index element={<Home />} />
        <Route path="about" element={<About />} />
        <Route path="services" element={<Services />} />
        <Route path="services/maintenance" element={<Maintenance />} />
        <Route path="services/:slug" element={<ServiceDetail />} />
        <Route path="projects" element={<Projects />} />
        <Route path="projects/:slug" element={<ProjectDetail />} />
        {/* পুরনো লিংক নতুন জায়গায় পাঠানো হয় */}
        <Route path="portfolio" element={<Navigate to="/projects" replace />} />
        <Route path="gallery" element={<Gallery />} />
        <Route path="blog" element={<Blog />} />
        <Route path="blog/:id" element={<BlogDetail />} />
        <Route path="faq" element={<FAQ />} />
        <Route path="contact" element={<Contact />} />
        <Route path="appointment" element={<Appointment />} />
        <Route path="quote" element={<QuoteRequest />} />
        <Route path="consultation" element={<Consultation />} />
      </Route>

      <Route path="/admin/login" element={<AdminLogin />} />

      <Route
        path="/admin"
        element={
          <ProtectedRoute>
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/admin/dashboard" replace />} />
        <Route path="dashboard" element={<AdminDashboard />} />
        <Route path="leads" element={<AdminLeads />} />
        <Route path="knowledge" element={<AdminKnowledge />} />
        <Route path="gallery" element={<AdminGallery />} />
        <Route path="media" element={<AdminMedia />} />
        <Route path="inquiries" element={<AdminInquiries />} />
        <Route path="projects" element={<AdminProjects />} />
        <Route path="projects/:id" element={<AdminProjectEditor />} />
        <Route path="portfolio" element={<Navigate to="/admin/projects" replace />} />
        <Route path="blog" element={<AdminBlog />} />
        <Route path="team" element={<AdminTeam />} />
      </Route>
    </Routes>
  )
}


export default AppRoutes