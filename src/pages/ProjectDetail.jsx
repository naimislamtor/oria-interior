import { useState, useEffect, useMemo, useRef } from 'react'
import { Link, useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ArrowLeft, ArrowRight, MapPin, Calendar, Ruler, Clock, User, Tag, Check, Play, Image as ImageIcon, Film,
} from 'lucide-react'
import axiosInstance from '../api/axiosInstance'
import WatermarkedImage from '../components/WatermarkedImage'
import Lightbox from '../components/Lightbox'
import { useLanguage } from '../context/LanguageContext'
import { optimizedImage, parseVideo } from '../utils/media'
import useNavbarHeight from '../utils/useNavbarHeight'

// ভিডিও: প্রথমে শুধু ছবি আর play বাটন দেখায়; ক্লিক করলে তবেই প্লেয়ার লোড হয়, তাই পেজ ভারী হয় না
function VideoPlayer({ url, title }) {
  const [playing, setPlaying] = useState(false)
  const video = parseVideo(url)
  if (!video) return null

  if (playing) {
    return (
      <div className="aspect-video w-full rounded-lg overflow-hidden bg-black">
        {video.type === 'embed' ? (
          <iframe
            src={`${video.src}${video.src.includes('?') ? '&' : '?'}autoplay=1`}
            title={title || 'Project video'}
            className="w-full h-full"
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
          />
        ) : (
          <video src={video.src} controls autoPlay playsInline className="w-full h-full" />
        )}
      </div>
    )
  }

  return (
    <button onClick={() => setPlaying(true)} className="group relative aspect-video w-full rounded-lg overflow-hidden bg-black block" aria-label="Play video">
      {video.thumbnail && <img src={video.thumbnail} alt="" loading="lazy" className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition" />}
      <span className="absolute inset-0 flex items-center justify-center">
        <span className="w-16 h-16 rounded-full flex items-center justify-center shadow-xl group-hover:scale-110 transition" style={{ backgroundColor: 'var(--accent)' }}>
          <Play size={26} fill="currentColor" style={{ color: 'var(--bg-primary)' }} className="ml-1" />
        </span>
      </span>
      {title && <span className="absolute bottom-0 inset-x-0 p-3 text-left text-sm font-medium text-white bg-gradient-to-t from-black/80 to-transparent">{title}</span>}
    </button>
  )
}

function ProjectDetail() {
  const { slug } = useParams()
  const { t } = useLanguage()
  const [project, setProject] = useState(null)
  const [related, setRelated] = useState([])
  const [status, setStatus] = useState('loading') // loading | ok | notfound
  const [lightboxIndex, setLightboxIndex] = useState(null)
  const [activeRoom, setActiveRoom] = useState(null)
  const roomRefs = useRef({})
  const navHeight = useNavbarHeight()

  useEffect(() => {
    setStatus('loading')
    window.scrollTo(0, 0)
    axiosInstance
      .get(`/api/projects/${encodeURIComponent(slug)}`)
      .then((res) => {
        setProject(res.data.data)
        setStatus('ok')
        document.title = `${res.data.data.title} | Oria Interior`
      })
      .catch(() => setStatus('notfound'))

    axiosInstance
      .get('/api/projects')
      .then((res) => setRelated(res.data.data || []))
      .catch(() => {})
  }, [slug])

  const rooms = useMemo(() => (project?.rooms || []).filter((r) => r.images.length || r.videos.length || r.description), [project])

  // সব রুমের ছবি একটা তালিকায়, যাতে lightbox-এ এক রুম থেকে পরের রুমে চলে যাওয়া যায়
  const allImages = useMemo(
    () => rooms.flatMap((r) => r.images.map((img) => ({ ...img, roomName: r.name }))),
    [rooms],
  )
  const imageStartIndex = useMemo(() => {
    const starts = {}
    let n = 0
    rooms.forEach((r) => { starts[r._id] = n; n += r.images.length })
    return starts
  }, [rooms])

  // স্ক্রল করার সময় কোন রুম দেখা যাচ্ছে, সেটা রুম-বারে হাইলাইট করে
  useEffect(() => {
    if (!rooms.length) return
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
        if (visible[0]) setActiveRoom(visible[0].target.dataset.room)
      },
      { rootMargin: `-${navHeight + 80}px 0px -55% 0px` },
    )
    Object.values(roomRefs.current).forEach((el) => el && observer.observe(el))
    return () => observer.disconnect()
  }, [rooms, navHeight])

  const scrollToRoom = (id) => {
    const el = roomRefs.current[id]
    if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - navHeight - (rooms.length > 1 ? 76 : 16), behavior: 'smooth' })
  }

  if (status === 'loading') {
    return (
      <div className="min-h-[60vh] flex items-center justify-center" style={{ backgroundColor: 'var(--bg-section)' }}>
        <div className="w-10 h-10 border-4 rounded-full animate-spin" style={{ borderColor: 'var(--border-color)', borderTopColor: 'var(--accent)' }} />
      </div>
    )
  }

  if (status === 'notfound' || !project) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4 px-4 text-center" style={{ backgroundColor: 'var(--bg-section)' }}>
        <p className="text-lg" style={{ color: 'var(--text-secondary)' }}>{t('projectsPage.notFound')}</p>
        <Link to="/projects" className="inline-flex items-center gap-2 px-6 py-2.5 rounded font-semibold" style={{ backgroundColor: 'var(--accent)', color: 'var(--bg-primary)' }}>
          <ArrowLeft size={16} /> {t('projectsPage.back')}
        </Link>
      </div>
    )
  }

  const facts = [
    { icon: User, label: t('projectsPage.client'), value: project.client },
    { icon: MapPin, label: t('projectsPage.location'), value: project.location },
    { icon: Ruler, label: t('projectsPage.area'), value: project.area },
    { icon: Calendar, label: t('projectsPage.year'), value: project.year },
    { icon: Clock, label: t('projectsPage.duration'), value: project.duration },
    { icon: Tag, label: t('projectsPage.category'), value: project.category },
  ].filter((f) => f.value)

  const moreProjects = related
    .filter((p) => p._id !== project._id)
    .sort((a, b) => (b.category === project.category) - (a.category === project.category))
    .slice(0, 3)

  return (
    <div style={{ backgroundColor: 'var(--bg-section)' }}>
      {/* Hero */}
      <section className="relative h-[55vh] min-h-[380px] overflow-hidden" style={{ backgroundColor: 'var(--bg-primary)' }}>
        {project.coverImage && (
          <img src={optimizedImage(project.coverImage, 1920)} alt={project.title} className="absolute inset-0 w-full h-full object-cover" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-black/20" />
        <div className="relative h-full max-w-7xl mx-auto px-4 flex flex-col justify-end pb-12">
          <Link to="/projects" className="inline-flex items-center gap-1.5 text-sm text-white/80 hover:text-white mb-5 w-fit">
            <ArrowLeft size={16} /> {t('projectsPage.back')}
          </Link>
          <motion.span initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full w-fit mb-3" style={{ backgroundColor: 'var(--accent)', color: 'var(--bg-primary)' }}>
            {project.category}
          </motion.span>
          <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="text-3xl md:text-5xl font-bold text-white max-w-4xl">
            {project.title}
          </motion.h1>
          {project.summary && (
            <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="mt-3 text-white/80 max-w-2xl text-lg">
              {project.summary}
            </motion.p>
          )}
        </div>
      </section>

      {/* তথ্যের বার */}
      {facts.length > 0 && (
        <section className="border-b" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
          <div className="max-w-7xl mx-auto px-4 py-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-5">
            {facts.map((f) => (
              <div key={f.label} className="flex items-start gap-3">
                <f.icon size={18} className="mt-0.5 shrink-0" style={{ color: 'var(--accent)' }} />
                <div className="min-w-0">
                  <p className="text-xs uppercase tracking-wide" style={{ color: 'var(--text-muted)' }}>{f.label}</p>
                  <p className="text-sm font-semibold break-words" style={{ color: 'var(--text-primary)' }}>{f.value}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* বিবরণ + কাজের তালিকা + কভার ভিডিও */}
      {(project.description || project.scope?.length > 0 || project.coverVideo) && (
        <section className="max-w-7xl mx-auto px-4 py-14 grid grid-cols-1 lg:grid-cols-3 gap-10">
          <div className="lg:col-span-2 space-y-8">
            {project.description && (
              <div>
                <h2 className="text-2xl font-bold mb-4" style={{ color: 'var(--text-primary)' }}>{t('projectsPage.overview')}</h2>
                <p className="leading-relaxed whitespace-pre-line" style={{ color: 'var(--text-secondary)' }}>{project.description}</p>
              </div>
            )}
            {project.coverVideo && (
              <div>
                <h3 className="text-lg font-bold mb-3" style={{ color: 'var(--text-primary)' }}>{t('projectsPage.projectVideo')}</h3>
                <VideoPlayer url={project.coverVideo} title={project.title} />
              </div>
            )}
          </div>
          {project.scope?.length > 0 && (
            <aside className="rounded-xl p-6 h-fit" style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)' }}>
              <h3 className="font-bold mb-4" style={{ color: 'var(--text-primary)' }}>{t('projectsPage.scope')}</h3>
              <ul className="space-y-2.5">
                {project.scope.map((s) => (
                  <li key={s} className="flex items-start gap-2 text-sm" style={{ color: 'var(--text-secondary)' }}>
                    <Check size={16} className="mt-0.5 shrink-0" style={{ color: 'var(--accent)' }} /> {s}
                  </li>
                ))}
              </ul>
            </aside>
          )}
        </section>
      )}

      {/* রুম অনুযায়ী ছবি ও ভিডিও */}
      {rooms.length > 0 && (
        <section className="pb-16">
          <div className="max-w-7xl mx-auto px-4">
            <h2 className="text-2xl md:text-3xl font-bold mb-6" style={{ color: 'var(--text-primary)' }}>{t('projectsPage.roomsTitle')}</h2>
          </div>

          {/* রুমের বার: স্ক্রল করলেও উপরে আটকে থাকে */}
          {rooms.length > 1 && (
            <div className="sticky z-30 border-y shadow-sm" style={{ top: navHeight, backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
              <div className="max-w-7xl mx-auto px-4 flex gap-2 overflow-x-auto py-3">
                {rooms.map((r) => (
                  <button
                    key={r._id}
                    onClick={() => scrollToRoom(r._id)}
                    className="px-4 py-1.5 rounded-full text-sm font-semibold whitespace-nowrap transition"
                    style={
                      activeRoom === r._id
                        ? { backgroundColor: 'var(--accent)', color: 'var(--bg-primary)' }
                        : { backgroundColor: 'var(--bg-section)', color: 'var(--text-secondary)', border: '1px solid var(--border-color)' }
                    }
                  >
                    {r.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="max-w-7xl mx-auto px-4 space-y-16 mt-10">
            {rooms.map((room, roomIdx) => (
              <div key={room._id} ref={(el) => { roomRefs.current[room._id] = el }} data-room={room._id}>
                <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider mb-1" style={{ color: 'var(--accent)' }}>
                      {String(roomIdx + 1).padStart(2, '0')}
                    </p>
                    <h3 className="text-xl md:text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>{room.name}</h3>
                    {room.description && <p className="mt-2 max-w-3xl text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>{room.description}</p>}
                  </div>
                  <div className="flex gap-3 text-xs" style={{ color: 'var(--text-muted)' }}>
                    {room.images.length > 0 && <span className="flex items-center gap-1"><ImageIcon size={13} /> {room.images.length}</span>}
                    {room.videos.length > 0 && <span className="flex items-center gap-1"><Film size={13} /> {room.videos.length}</span>}
                  </div>
                </div>

                {room.images.length > 0 && (
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 md:gap-3">
                    {room.images.map((img, i) => (
                      <button
                        key={img._id}
                        onClick={() => setLightboxIndex(imageStartIndex[room._id] + i)}
                        className={`group relative overflow-hidden rounded-lg text-left ${
                          i === 0 && room.images.length >= 5 ? 'col-span-2 row-span-2' : ''
                        }`}
                      >
                        <WatermarkedImage
                          src={optimizedImage(img.url, i === 0 && room.images.length >= 5 ? 1000 : 600)}
                          alt={img.caption || room.name}
                          loading="lazy"
                          className="w-full h-full aspect-[4/3]"
                          imgClassName="group-hover:scale-105 transition duration-500"
                          watermarkSize="sm"
                          showOverlayText={false}
                        />
                        {img.caption && (
                          <span className="absolute bottom-0 inset-x-0 p-2.5 text-xs text-white bg-gradient-to-t from-black/75 to-transparent opacity-0 group-hover:opacity-100 transition z-20">
                            {img.caption}
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                )}

                {room.videos.length > 0 && (
                  <div className={`grid grid-cols-1 ${room.videos.length > 1 ? 'md:grid-cols-2' : 'max-w-4xl'} gap-4 mt-4`}>
                    {room.videos.map((v) => <VideoPlayer key={v._id} url={v.url} title={v.caption} />)}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* আরও প্রজেক্ট */}
      {moreProjects.length > 0 && (
        <section className="py-16 border-t" style={{ borderColor: 'var(--border-color)' }}>
          <div className="max-w-7xl mx-auto px-4">
            <h2 className="text-2xl font-bold mb-8" style={{ color: 'var(--text-primary)' }}>{t('projectsPage.related')}</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {moreProjects.map((p) => (
                <Link key={p._id} to={`/projects/${p.slug}`} className="group relative overflow-hidden rounded-lg h-64 block">
                  <WatermarkedImage src={optimizedImage(p.coverImage, 800)} alt={p.title} loading="lazy" className="w-full h-full" imgClassName="group-hover:scale-110 transition duration-500" showOverlayText={false} />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent flex flex-col justify-end p-5 pointer-events-none z-20">
                    <p className="text-xs font-semibold uppercase mb-1" style={{ color: 'var(--accent)' }}>{p.category}</p>
                    <h3 className="text-white font-bold">{p.title}</h3>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* CTA */}
      <section className="py-16" style={{ backgroundColor: 'var(--accent)' }}>
        <div className="max-w-4xl mx-auto px-4 text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-4" style={{ color: 'var(--bg-primary)' }}>{t('projectsPage.ctaTitle')}</h2>
          <p className="mb-8 opacity-80" style={{ color: 'var(--bg-primary)' }}>{t('projectsPage.ctaText')}</p>
          <Link to="/quote" className="btn-animated inline-flex items-center gap-2 px-7 py-3 rounded font-semibold" style={{ backgroundColor: 'var(--bg-primary)', color: 'var(--text-on-dark)' }}>
            {t('projectsPage.ctaBtn')} <ArrowRight size={18} className="icon-slide" />
          </Link>
        </div>
      </section>

      {lightboxIndex !== null && (
        <Lightbox images={allImages} index={lightboxIndex} onChange={setLightboxIndex} onClose={() => setLightboxIndex(null)} />
      )}
    </div>
  )
}

export default ProjectDetail
