import { useState, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ArrowRight, Sofa, Building2, Briefcase, Utensils, PenTool, Box,
  Star, Quote, MessageCircle, CheckCircle2, Search, PencilRuler, Hammer, Sparkles
} from 'lucide-react'
import HeroSlider from '../components/HeroSlider'
import WatermarkedImage from '../components/WatermarkedImage'
import { useLanguage } from '../context/LanguageContext'
import axiosInstance from '../api/axiosInstance'
import { optimizedImage } from '../utils/media'

function Counter({ end, suffix }) {
  const [count, setCount] = useState(0)
  const ref = useRef(null)
  const [started, setStarted] = useState(false)

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting && !started) setStarted(true) },
      { threshold: 0.5 }
    )
    if (ref.current) observer.observe(ref.current)
    return () => observer.disconnect()
  }, [started])

  useEffect(() => {
    if (!started) return
    let start = 0
    const duration = 1500
    const increment = end / (duration / 16)
    const timer = setInterval(() => {
      start += increment
      if (start >= end) { setCount(end); clearInterval(timer) }
      else setCount(Math.floor(start))
    }, 16)
    return () => clearInterval(timer)
  }, [started, end])

  return (
    <h3 ref={ref} className="text-3xl md:text-4xl font-bold" style={{ color: 'var(--bg-primary)' }}>
      {count}{suffix}
    </h3>
  )
}

function Home() {
  const { t } = useLanguage()

  const services = [
    { icon: Sofa, title: t('services.residentialTitle'), desc: t('services.residentialDesc') },
    { icon: Building2, title: t('services.commercialTitle'), desc: t('services.commercialDesc') },
    { icon: Briefcase, title: t('services.officeTitle'), desc: t('services.officeDesc') },
    { icon: Utensils, title: t('services.restaurantTitle'), desc: t('services.restaurantDesc') },
    { icon: PenTool, title: t('services.furnitureTitle'), desc: t('services.furnitureDesc') },
    { icon: Box, title: t('services.visualizationTitle'), desc: t('services.visualizationDesc') },
  ]

  // অ্যাডমিন থেকে Featured করা প্রজেক্ট দেখায়; না থাকলে নিচের নমুনাগুলো দেখায়
  const [featuredProjects, setFeaturedProjects] = useState([])
  useEffect(() => {
    axiosInstance
      .get('/api/projects?featured=true')
      .then((res) => setFeaturedProjects(res.data.data || []))
      .catch(() => {})
  }, [])

  const sampleProjects = [
    { title: 'Modern Living Room', category: 'Residential', img: '/images/hero-mobile-1.jpeg' },
    { title: 'Luxury Bedroom Suite', category: 'Residential', img: '/images/hero-mobile-3.jpeg' },
    { title: 'Corporate Office Space', category: 'Commercial', img: 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?q=80&w=800' },
    { title: 'Fine Dining Restaurant', category: 'Restaurant', img: '/images/resturent.jpeg' },
  ]

  const projects = featuredProjects.length
    ? featuredProjects.slice(0, 4).map((p) => ({ title: p.title, category: p.category, img: optimizedImage(p.coverImage, 600), slug: p.slug }))
    : sampleProjects

  const testimonials = [
    { name: 'Sarah Ahmed', role: 'Hclass="w-full h-72 object-cover group-hover:scale-110 transition duration-500omeowner', text: 'Oria Interior transformed our home beyond our expectations. Professional, creative, and on time.' },
    { name: 'Rafiq Hossain', role: 'Restaurant Owner', text: 'They understood our vision perfectly and delivered a stunning dining space that customers love.' },
    { name: 'Nadia Islam', role: 'Office Manager', text: 'Our new office design boosted team morale instantly. Highly recommend their expertise.' },
  ]

  const stats = [
    { number: 100, suffix: '+', label: t('stats.completedProjects') },
    { number: 13, suffix: '+', label: t('stats.yearsExperience') },
    { number: 80, suffix: '+', label: t('stats.happyClients') },
    { number: 100, suffix: '%', label: t('stats.onTimeDelivery') },
  ]

  const process = [
    { icon: Search, step: '01', title: t('process.step1Title'), desc: t('process.step1Desc') },
    { icon: PencilRuler, step: '02', title: t('process.step2Title'), desc: t('process.step2Desc') },
    { icon: Hammer, step: '03', title: t('process.step3Title'), desc: t('process.step3Desc') },
    { icon: Sparkles, step: '04', title: t('process.step4Title'), desc: t('process.step4Desc') },
  ]

  const blogs = [
    { title: '10 Modern Interior Trends for 2026', date: 'Jun 15, 2026', img: 'https://images.unsplash.com/photo-1618219944342-824e40a13285?q=80&w=600' },
    { title: 'How to Choose the Right Color Palette', date: 'Jun 02, 2026', img: 'https://images.unsplash.com/photo-1565182999561-18d7dc61c393?q=80&w=600' },
    { title: 'Small Space, Big Style: Smart Tips', date: 'May 20, 2026', img: 'https://images.unsplash.com/photo-1484154218962-a197022b5858?q=80&w=600' },
  ]

  return (
    <div style={{ backgroundColor: 'var(--bg-section)' }}>

      {/* Hero Slider */}
      <HeroSlider />

      {/* Stats Bar */}
      <section style={{ backgroundColor: 'var(--accent)' }}>
        <div className="max-w-7xl mx-auto px-4 py-8 grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
          {stats.map((stat) => (
            <div key={stat.label}>
              <Counter end={stat.number} suffix={stat.suffix} />
              <p className="text-sm font-medium opacity-80" style={{ color: 'var(--bg-primary)' }}>{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* About Section */}
      <section className="max-w-7xl mx-auto px-4 py-20 grid md:grid-cols-2 gap-12 items-center">
        <motion.div initial={{ opacity: 0, x: -30 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ duration: 0.6 }} className="relative">
          <img src="https://images.unsplash.com/photo-1616594039964-ae9021a400a0?q=80&w=800" alt="About" className="rounded-lg shadow-xl w-full h-[420px] object-cover" />
          <div className="absolute -bottom-6 -right-6 bg-white p-5 rounded-lg shadow-xl hidden md:flex items-center gap-3 border" style={{ borderColor: 'var(--border-color)' }}>
            <div className="p-3 rounded-full" style={{ backgroundColor: 'color-mix(in srgb, var(--accent) 15%, transparent)' }}>
              <CheckCircle2 style={{ color: 'var(--accent)' }} size={26} />
            </div>
            <div>
              <p className="font-bold text-lg" style={{ color: 'var(--text-primary)' }}>{t('about.yearsExcellence')}</p>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{t('about.excellenceTag')}</p>
            </div>
          </div>
        </motion.div>
        <motion.div initial={{ opacity: 0, x: 30 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ duration: 0.6 }}>
          <p className="font-semibold uppercase tracking-wider text-sm mb-3" style={{ color: 'var(--accent)' }}>{t('about.tag')}</p>
          <h2 className="text-3xl md:text-4xl font-bold mb-5" style={{ color: 'var(--text-primary)' }}>{t('about.title')}</h2>
          <p className="mb-4 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>{t('about.desc')}</p>
          <div className="grid grid-cols-2 gap-4 mb-6">
            {[t('about.feature1'), t('about.feature2'), t('about.feature3'), t('about.feature4')].map((item) => (
              <div key={item} className="flex items-center gap-2">
                <CheckCircle2 size={18} style={{ color: 'var(--accent)' }} className="flex-shrink-0" />
                <span className="text-sm" style={{ color: 'var(--text-secondary)' }}>{item}</span>
              </div>
            ))}
          </div>
          <Link to="/about" className="inline-flex items-center gap-2 font-semibold hover:gap-3 transition-all" style={{ color: 'var(--accent)' }}>
            {t('about.learnMore')} <ArrowRight size={18} />
          </Link>
        </motion.div>
      </section>

      {/* Services */}
      <section className="py-20" style={{ backgroundColor: 'var(--bg-card)' }}>
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center mb-14">
            <p className="font-semibold uppercase tracking-wider text-sm mb-3" style={{ color: 'var(--accent)' }}>{t('services.tag')}</p>
            <h2 className="text-3xl md:text-4xl font-bold" style={{ color: 'var(--text-primary)' }}>{t('services.title')}</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {services.map((service, idx) => {
              const Icon = service.icon
              return (
                <motion.div key={service.title} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.4, delay: idx * 0.1 }}
                  className="premium-card p-7 group" style={{ backgroundColor: 'var(--bg-section)', border: '1px solid var(--border-color)' }}>
                  <div className="w-12 h-12 rounded-lg flex items-center justify-center mb-4" style={{ backgroundColor: 'color-mix(in srgb, var(--accent) 12%, transparent)' }}>
                    <Icon style={{ color: 'var(--accent)' }} size={24} />
                  </div>
                  <h3 className="text-lg font-bold mb-2" style={{ color: 'var(--text-primary)' }}>{service.title}</h3>
                  <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>{service.desc}</p>
                </motion.div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Process */}
      <section className="max-w-7xl mx-auto px-4 py-20">
        <div className="text-center mb-14">
          <p className="font-semibold uppercase tracking-wider text-sm mb-3" style={{ color: 'var(--accent)' }}>{t('process.tag')}</p>
          <h2 className="text-3xl md:text-4xl font-bold" style={{ color: 'var(--text-primary)' }}>{t('process.title')}</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 relative">
          <div className="hidden md:block absolute top-10 left-0 right-0 h-0.5 mx-20" style={{ backgroundColor: 'var(--border-color)' }} />
          {process.map((p, idx) => {
            const Icon = p.icon
            return (
              <motion.div key={p.step} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.4, delay: idx * 0.15 }} className="relative text-center">
                <div className="w-20 h-20 mx-auto rounded-full flex items-center justify-center mb-5 relative z-10" style={{ backgroundColor: 'var(--bg-primary)' }}>
                  <Icon style={{ color: 'var(--accent)' }} size={28} />
                </div>
                <span className="font-bold text-sm" style={{ color: 'var(--accent)' }}>{p.step}</span>
                <h3 className="text-lg font-bold mt-1 mb-2" style={{ color: 'var(--text-primary)' }}>{p.title}</h3>
                <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>{p.desc}</p>
              </motion.div>
            )
          })}
        </div>
      </section>

      {/* Before & After */}
      <section className="py-20" style={{ backgroundColor: 'var(--bg-primary)' }}>
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center mb-14">
            <p className="font-semibold uppercase tracking-wider text-sm mb-3" style={{ color: 'var(--accent)' }}>{t('transformations.tag')}</p>
            <h2 className="text-3xl md:text-4xl font-bold" style={{ color: 'var(--text-on-dark)' }}>{t('transformations.title')}</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="relative rounded-lg overflow-hidden">
              <img src="/images/before.jpeg" alt="Before" className="w-full h-72 object-cover" />
              <span className="absolute top-4 left-4 bg-red-500 text-white text-xs font-bold px-3 py-1 rounded-full">{t('transformations.before')}</span>
            </div>
            <div className="relative rounded-lg overflow-hidden">
              <img src="/images/after.jpeg" alt="After" className="w-full h-72 object-cover" />
              <span className="absolute top-4 left-4 text-xs font-bold px-3 py-1 rounded-full" style={{ backgroundColor: 'var(--accent)', color: 'var(--bg-primary)' }}>{t('transformations.after')}</span>
            </div>
          </div>
          <div className="text-center mt-10">
            <Link to="/gallery" className="inline-flex items-center gap-2 border px-7 py-3 rounded font-semibold transition hover:opacity-80" style={{ borderColor: 'rgba(255,255,255,0.3)', color: 'var(--text-on-dark)' }}>
              {t('transformations.viewMore')} <ArrowRight size={18} />
            </Link>
          </div>
        </div>
      </section>

      {/* Projects */}
      <section className="max-w-7xl mx-auto px-4 py-20">
        <div className="text-center mb-14">
          <p className="font-semibold uppercase tracking-wider text-sm mb-3" style={{ color: 'var(--accent)' }}>{t('projects.tag')}</p>
          <h2 className="text-3xl md:text-4xl font-bold" style={{ color: 'var(--text-primary)' }}>{t('projects.title')}</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {projects.map((project, idx) => (
            <motion.div key={project.slug || project.title} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.4, delay: idx * 0.1 }}
              className="group relative overflow-hidden rounded-lg cursor-pointer">
              <Link to={project.slug ? `/projects/${project.slug}` : '/projects'} className="block">
                <WatermarkedImage src={project.img} alt={project.title} loading="lazy" className="w-full h-72" imgClassName="group-hover:scale-110 transition duration-500" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition flex flex-col justify-end p-5 pointer-events-none z-20">
                  <p className="text-xs font-semibold uppercase mb-1" style={{ color: 'var(--accent)' }}>{project.category}</p>
                  <h3 className="text-white font-bold">{project.title}</h3>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
        <div className="text-center mt-10">
          <Link to="/projects" className="inline-flex items-center gap-2 px-7 py-3 rounded font-semibold transition" style={{ backgroundColor: 'var(--bg-primary)', color: 'var(--text-on-dark)' }}>
            {t('projects.viewAll')} <ArrowRight size={18} />
          </Link>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-20" style={{ backgroundColor: 'var(--bg-card)' }}>
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center mb-14">
            <p className="font-semibold uppercase tracking-wider text-sm mb-3" style={{ color: 'var(--accent)' }}>{t('testimonials.tag')}</p>
            <h2 className="text-3xl md:text-4xl font-bold" style={{ color: 'var(--text-primary)' }}>{t('testimonials.title')}</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {testimonials.map((t, idx) => (
              <motion.div key={t.name} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.4, delay: idx * 0.1 }}
                className="premium-card p-7" style={{ backgroundColor: 'var(--bg-section)', border: '1px solid var(--border-color)' }}>
                <Quote style={{ color: 'var(--accent)' }} className="mb-4" size={28} />
                <p className="text-sm leading-relaxed mb-5" style={{ color: 'var(--text-secondary)' }}>{t.text}</p>
                <div className="flex items-center gap-1 mb-3">
                  {[...Array(5)].map((_, i) => <Star key={i} size={14} style={{ color: 'var(--accent)', fill: 'var(--accent)' }} />)}
                </div>
                <p className="font-semibold" style={{ color: 'var(--text-primary)' }}>{t.name}</p>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{t.role}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Blog */}
      <section className="max-w-7xl mx-auto px-4 py-20">
        <div className="text-center mb-14">
          <p className="font-semibold uppercase tracking-wider text-sm mb-3" style={{ color: 'var(--accent)' }}>{t('blog.tag')}</p>
          <h2 className="text-3xl md:text-4xl font-bold" style={{ color: 'var(--text-primary)' }}>{t('blog.title')}</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {blogs.map((blog, idx) => (
            <motion.div key={blog.title} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.4, delay: idx * 0.1 }} className="group cursor-pointer">
              <div className="overflow-hidden rounded-lg mb-4">
                <img src={blog.img} alt={blog.title} className="w-full h-56 object-cover group-hover:scale-110 transition duration-500" />
              </div>
              <p className="text-xs font-semibold mb-2" style={{ color: 'var(--accent)' }}>{blog.date}</p>
              <h3 className="text-lg font-bold transition" style={{ color: 'var(--text-primary)' }}>{blog.title}</h3>
            </motion.div>
          ))}
        </div>
        <div className="text-center mt-10">
          <Link to="/blog" className="inline-flex items-center gap-2 font-semibold hover:gap-3 transition-all" style={{ color: 'var(--accent)' }}>
            {t('blog.readAll')} <ArrowRight size={18} />
          </Link>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16" style={{ backgroundColor: 'var(--accent)' }}>
        <div className="max-w-4xl mx-auto px-4 text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-4" style={{ color: 'var(--bg-primary)' }}>{t('cta.title')}</h2>
          <p className="mb-8 max-w-xl mx-auto opacity-80" style={{ color: 'var(--bg-primary)' }}>{t('cta.subtitle')}</p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link to="/consultation" className="btn-animated px-7 py-3 rounded font-semibold transition" style={{ backgroundColor: 'var(--bg-primary)', color: 'var(--text-on-dark)' }}>
              {t('cta.bookBtn')}
            </Link>
            <Link to="/contact" className="border px-7 py-3 rounded font-semibold transition hover:opacity-80" style={{ borderColor: 'var(--bg-primary)', color: 'var(--bg-primary)' }}>
              {t('cta.contactBtn')}
            </Link>
          </div>
        </div>
      </section>

    </div>
  )
}

export default Home