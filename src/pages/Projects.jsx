import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { MapPin, Calendar, ArrowRight, Search, DoorOpen, Image as ImageIcon, Film } from 'lucide-react'
import { Link } from 'react-router-dom'
import axiosInstance from '../api/axiosInstance'
import WatermarkedImage from '../components/WatermarkedImage'
import { useLanguage } from '../context/LanguageContext'
import { optimizedImage } from '../utils/media'
import useNavbarHeight from '../utils/useNavbarHeight'

function Projects() {
  const { t } = useLanguage()
  const navHeight = useNavbarHeight()
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [activeCategory, setActiveCategory] = useState('All')
  const [search, setSearch] = useState('')

  useEffect(() => {
    axiosInstance
      .get('/api/projects')
      .then((res) => setProjects(res.data.data || []))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false))
  }, [])

  // ক্যাটাগরিগুলো আসল প্রজেক্ট থেকেই তৈরি হয়, তাই নতুন ক্যাটাগরি (যেমন Hospital) নিজে থেকেই যোগ হবে
  const categories = ['All', ...Array.from(new Set(projects.map((p) => p.category).filter(Boolean)))]

  const q = search.trim().toLowerCase()
  const filtered = projects.filter(
    (p) =>
      (activeCategory === 'All' || p.category === activeCategory) &&
      (!q || [p.title, p.location, p.client, p.category, p.summary].some((v) => (v || '').toLowerCase().includes(q))),
  )

  return (
    <div style={{ backgroundColor: 'var(--bg-section)' }}>
      {/* Header */}
      <section className="relative py-24 overflow-hidden" style={{ backgroundColor: 'var(--bg-primary)', color: 'var(--text-on-dark)' }}>
        <div className="absolute inset-0">
          <img
            src={optimizedImage(projects[0]?.coverImage, 1600) || 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?q=80&w=1600'}
            alt=""
            className="w-full h-full object-cover opacity-25"
          />
        </div>
        <div className="relative max-w-7xl mx-auto px-4 text-center">
          <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="font-semibold uppercase tracking-wider text-sm mb-3" style={{ color: 'var(--accent)' }}>
            {t('projectsPage.tag')}
          </motion.p>
          <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="text-4xl md:text-5xl font-bold mb-4">
            {t('projectsPage.title')} <span style={{ color: 'var(--accent)' }}>{t('projectsPage.titleAccent')}</span>
          </motion.h1>
          <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="max-w-2xl mx-auto opacity-75 text-lg">
            {t('projectsPage.subtitle')}
          </motion.p>
        </div>
      </section>

      {/* Filter + Search */}
      <section className="sticky z-30 py-4 border-b shadow-sm" style={{ top: navHeight, backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
        <div className="max-w-7xl mx-auto px-4 flex flex-col md:flex-row gap-3 md:items-center md:justify-between">
          <div className="flex gap-2 overflow-x-auto pb-1 md:pb-0 md:flex-wrap">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className="px-5 py-2 rounded-full text-sm font-semibold transition-all whitespace-nowrap"
                style={
                  activeCategory === cat
                    ? { backgroundColor: 'var(--accent)', color: 'var(--bg-primary)' }
                    : { backgroundColor: 'var(--bg-section)', color: 'var(--text-secondary)', border: '1px solid var(--border-color)' }
                }
              >
                {cat === 'All' ? t('projectsPage.all') : cat}
              </button>
            ))}
          </div>
          <div className="relative md:w-72">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('projectsPage.search')}
              className="w-full pl-9 pr-3 py-2 rounded-full text-sm outline-none"
              style={{ backgroundColor: 'var(--bg-section)', border: '1px solid var(--border-color)', color: 'var(--text-primary)' }}
            />
          </div>
        </div>
      </section>

      {/* Projects Grid */}
      <section className="max-w-7xl mx-auto px-4 py-16">
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-96 rounded-lg animate-pulse" style={{ backgroundColor: 'var(--border-color)' }} />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <p className="text-center py-16" style={{ color: 'var(--text-secondary)' }}>{t('projectsPage.empty')}</p>
        ) : (
          <motion.div layout className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <AnimatePresence>
              {filtered.map((project) => (
                <motion.div
                  key={project._id}
                  layout
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.3 }}
                >
                  <Link
                    to={`/projects/${project.slug}`}
                    className="premium-card group overflow-hidden flex flex-col h-full"
                    style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)' }}
                  >
                    <div className="overflow-hidden h-60 relative">
                      <WatermarkedImage
                        src={optimizedImage(project.coverImage, 800)}
                        alt={project.title}
                        loading="lazy"
                        className="w-full h-full"
                        imgClassName="group-hover:scale-110 transition duration-500"
                      />
                      <span className="absolute top-3 right-3 text-xs font-bold px-3 py-1 rounded-full z-20" style={{ backgroundColor: 'var(--accent)', color: 'var(--bg-primary)' }}>
                        {project.category}
                      </span>
                    </div>
                    <div className="p-6 flex-1 flex flex-col">
                      <h3 className="text-lg font-bold mb-2" style={{ color: 'var(--text-primary)' }}>{project.title}</h3>
                      {project.summary && (
                        <p className="text-sm mb-4 leading-relaxed line-clamp-2" style={{ color: 'var(--text-secondary)' }}>{project.summary}</p>
                      )}
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs mb-4" style={{ color: 'var(--text-muted)' }}>
                        {project.location && <span className="flex items-center gap-1"><MapPin size={12} /> {project.location}</span>}
                        {project.year && <span className="flex items-center gap-1"><Calendar size={12} /> {project.year}</span>}
                      </div>
                      <div className="mt-auto pt-4 border-t flex items-center justify-between text-xs" style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}>
                        <div className="flex gap-3">
                          {project.roomCount > 0 && <span className="flex items-center gap-1"><DoorOpen size={13} /> {project.roomCount}{t('projectsPage.rooms')}</span>}
                          {project.imageCount > 0 && <span className="flex items-center gap-1"><ImageIcon size={13} /> {project.imageCount}</span>}
                          {project.videoCount > 0 && <span className="flex items-center gap-1"><Film size={13} /> {project.videoCount}</span>}
                        </div>
                        <span className="flex items-center gap-1 font-semibold" style={{ color: 'var(--accent)' }}>
                          {t('projectsPage.viewProject')} <ArrowRight size={13} className="group-hover:translate-x-1 transition" />
                        </span>
                      </div>
                    </div>
                  </Link>
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </section>

      {/* CTA */}
      <section className="py-16" style={{ backgroundColor: 'var(--accent)' }}>
        <div className="max-w-4xl mx-auto px-4 text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-4" style={{ color: 'var(--bg-primary)' }}>{t('projectsPage.ctaTitle')}</h2>
          <p className="mb-8 opacity-80" style={{ color: 'var(--bg-primary)' }}>{t('projectsPage.ctaText')}</p>
          <Link
            to="/quote"
            className="btn-animated inline-flex items-center gap-2 px-7 py-3 rounded font-semibold"
            style={{ backgroundColor: 'var(--bg-primary)', color: 'var(--text-on-dark)' }}
          >
            {t('projectsPage.ctaBtn')} <ArrowRight size={18} className="icon-slide" />
          </Link>
        </div>
      </section>
    </div>
  )
}

export default Projects
