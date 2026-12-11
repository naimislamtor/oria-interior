import { useState, useEffect, useMemo } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft, ArrowRight, ChevronUp, ChevronDown, Plus, Trash2, Star, Pencil, Save, X,
  Image as ImageIcon, Film, AlertTriangle, Check, ExternalLink, FolderInput, GripVertical, FolderOpen,
} from 'lucide-react'
import MediaPickerModal from '../../components/admin/MediaPickerModal'
import axiosInstance from '../../api/axiosInstance'
import { useAdminAuth } from '../../context/AdminAuthContext'
import { optimizedImage, parseVideo, linkWarning, isHttpUrl, splitLinks } from '../../utils/media'

const CATEGORY_SUGGESTIONS = ['Residential', 'Commercial', 'Office', 'Restaurant', 'Hospital', 'Hotel', 'Showroom', 'Educational']

const newKey = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36)

const emptyProject = {
  title: '', category: 'Residential', client: '', location: '', area: '', year: '', duration: '',
  coverImage: '', coverVideo: '', summary: '', description: '', scopeText: '',
  featured: false, published: true, order: 0, rooms: [],
}

const newRoom = (name = 'নতুন রুম') => ({ _key: newKey(), name, description: '', images: [], videos: [] })

// সার্ভার থেকে আসা ডেটায় প্রতিটা রুম/ছবি/ভিডিওর জন্য একটা স্থানীয় key বসায়
const withKeys = (p) => ({
  ...emptyProject,
  ...p,
  scopeText: (p.scope || []).join(', '),
  rooms: (p.rooms || []).map((r) => ({
    ...r,
    _key: r._id || newKey(),
    images: (r.images || []).map((m) => ({ ...m, _key: m._id || newKey() })),
    videos: (r.videos || []).map((m) => ({ ...m, _key: m._id || newKey() })),
  })),
})

const stripMedia = (list) => list.map(({ _id, url, caption }) => ({ ...(_id && { _id }), url, caption }))

const toPayload = (p) => ({
  title: p.title, category: p.category, client: p.client, location: p.location, area: p.area,
  year: p.year, duration: p.duration, coverImage: p.coverImage, coverVideo: p.coverVideo,
  summary: p.summary, description: p.description,
  scope: p.scopeText.split(',').map((s) => s.trim()).filter(Boolean),
  featured: p.featured, published: p.published, order: Number(p.order) || 0,
  rooms: p.rooms.map((r) => ({
    ...(r._id && { _id: r._id }),
    name: r.name, description: r.description,
    images: stripMedia(r.images), videos: stripMedia(r.videos),
  })),
})

const moveInArray = (arr, from, to) => {
  const copy = [...arr]
  const [item] = copy.splice(from, 1)
  copy.splice(to, 0, item)
  return copy
}

const inputCls = 'w-full px-3 py-2 rounded-lg border border-gray-200 text-sm outline-none focus:border-[#c9a84c] bg-white'
const labelCls = 'block text-xs font-semibold text-gray-600 mb-1'

function AdminProjectEditor() {
  const { id } = useParams()
  const isNew = id === 'new'
  const navigate = useNavigate()
  const { token } = useAdminAuth()

  const [project, setProject] = useState(emptyProject)
  const [savedSnapshot, setSavedSnapshot] = useState(JSON.stringify(toPayload(emptyProject)))
  const [loading, setLoading] = useState(!isNew)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState(null) // { type: 'error' | 'success', text }
  const [collapsed, setCollapsed] = useState({})
  const [selected, setSelected] = useState({}) // { [roomKey]: [imgKey, ...] }
  const [picker, setPicker] = useState(null) // মিডিয়া লাইব্রেরি থেকে বাছাইয়ের জানালা

  const headers = useMemo(() => ({ Authorization: `Bearer ${token}` }), [token])
  const isDirty = JSON.stringify(toPayload(project)) !== savedSnapshot

  useEffect(() => {
    if (isNew) return
    const load = async () => {
      try {
        const res = await axiosInstance.get(`/api/projects/admin/${id}`, { headers })
        const loaded = withKeys(res.data.data)
        setProject(loaded)
        setSavedSnapshot(JSON.stringify(toPayload(loaded)))
      } catch (err) {
        setMessage({ type: 'error', text: err.response?.data?.message || 'প্রজেক্ট লোড করা যায়নি।' })
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [id, isNew, headers])

  // সেভ না করে পেজ বন্ধ করলে সতর্ক করে
  useEffect(() => {
    if (!isDirty) return
    const warn = (e) => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [isDirty])

  const setField = (field, value) => setProject((p) => ({ ...p, [field]: value }))

  // ---------- রুম ----------
  const updateRoom = (roomKey, patch) =>
    setProject((p) => ({ ...p, rooms: p.rooms.map((r) => (r._key === roomKey ? { ...r, ...patch } : r)) }))

  const addRoom = () => setProject((p) => ({ ...p, rooms: [...p.rooms, newRoom(`রুম ${p.rooms.length + 1}`)] }))

  const moveRoom = (index, dir) =>
    setProject((p) => {
      const to = index + dir
      if (to < 0 || to >= p.rooms.length) return p
      return { ...p, rooms: moveInArray(p.rooms, index, to) }
    })

  const deleteRoom = (room) => {
    const count = room.images.length + room.videos.length
    if (count && !window.confirm(`"${room.name}" রুমে ${room.images.length}টি ছবি আর ${room.videos.length}টি ভিডিও আছে। রুমটা ডিলিট করবেন?`)) return
    setProject((p) => ({ ...p, rooms: p.rooms.filter((r) => r._key !== room._key) }))
  }

  // ---------- ছবি/ভিডিও ----------
  const addMedia = (roomKey, kind, urls) =>
    setProject((p) => ({
      ...p,
      rooms: p.rooms.map((r) => {
        if (r._key !== roomKey) return r
        const existing = new Set(r[kind].map((m) => m.url))
        const fresh = urls.filter((u) => !existing.has(u)).map((url) => ({ _key: newKey(), url, caption: '' }))
        return { ...r, [kind]: [...r[kind], ...fresh] }
      }),
    }))

  const updateMedia = (roomKey, kind, mediaKey, patch) =>
    setProject((p) => ({
      ...p,
      rooms: p.rooms.map((r) =>
        r._key !== roomKey ? r : { ...r, [kind]: r[kind].map((m) => (m._key === mediaKey ? { ...m, ...patch } : m)) },
      ),
    }))

  const removeMedia = (roomKey, kind, mediaKeys) => {
    const keys = new Set(mediaKeys)
    setProject((p) => ({
      ...p,
      rooms: p.rooms.map((r) => (r._key !== roomKey ? r : { ...r, [kind]: r[kind].filter((m) => !keys.has(m._key)) })),
    }))
    if (kind === 'images') clearSelection(roomKey)
  }

  const shiftMedia = (roomKey, kind, index, dir) =>
    setProject((p) => ({
      ...p,
      rooms: p.rooms.map((r) => {
        if (r._key !== roomKey) return r
        const to = index + dir
        if (to < 0 || to >= r[kind].length) return r
        return { ...r, [kind]: moveInArray(r[kind], index, to) }
      }),
    }))

  // এক বা একাধিক ছবি/ভিডিও অন্য রুমে (বা একই রুমের অন্য জায়গায়) সরায়।
  // beforeKey দিলে সেই ছবির আগে বসে, না দিলে রুমের শেষে।
  const moveMedia = (fromRoomKey, kind, mediaKeys, toRoomKey, beforeKey = null) => {
    const keys = new Set(mediaKeys)
    if (beforeKey && keys.has(beforeKey)) return
    setProject((p) => {
      const fromRoom = p.rooms.find((r) => r._key === fromRoomKey)
      if (!fromRoom) return p
      const moving = fromRoom[kind].filter((m) => keys.has(m._key))
      const rooms = p.rooms.map((r) => (r._key === fromRoomKey ? { ...r, [kind]: r[kind].filter((m) => !keys.has(m._key)) } : r))
      return {
        ...p,
        rooms: rooms.map((r) => {
          if (r._key !== toRoomKey) return r
          const list = [...r[kind]]
          const at = beforeKey ? list.findIndex((m) => m._key === beforeKey) : -1
          list.splice(at === -1 ? list.length : at, 0, ...moving)
          return { ...r, [kind]: list }
        }),
      }
    })
    clearSelection(fromRoomKey)
  }

  // ---------- একাধিক ছবি বাছাই ----------
  const toggleSelect = (roomKey, imgKey) =>
    setSelected((s) => {
      const list = s[roomKey] || []
      return { ...s, [roomKey]: list.includes(imgKey) ? list.filter((k) => k !== imgKey) : [...list, imgKey] }
    })
  const clearSelection = (roomKey) => setSelected((s) => ({ ...s, [roomKey]: [] }))
  const selectAll = (room) => setSelected((s) => ({ ...s, [room._key]: room.images.map((m) => m._key) }))

  // ---------- সেভ ----------
  const handleSave = async () => {
    setMessage(null)
    if (!project.title.trim()) {
      setMessage({ type: 'error', text: 'প্রজেক্টের নাম দিতে হবে।' })
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    const emptyNamed = project.rooms.find((r) => !r.name.trim())
    if (emptyNamed) {
      setMessage({ type: 'error', text: 'প্রতিটা রুমের একটা নাম দিতে হবে।' })
      return
    }
    setSaving(true)
    try {
      const payload = toPayload(project)
      const res = isNew
        ? await axiosInstance.post('/api/projects', payload, { headers })
        : await axiosInstance.put(`/api/projects/${id}`, payload, { headers })
      const saved = withKeys(res.data.data)
      setProject(saved)
      setSavedSnapshot(JSON.stringify(toPayload(saved)))
      setMessage({ type: 'success', text: 'প্রজেক্ট সেভ হয়েছে!' })
      if (isNew) navigate(`/admin/projects/${saved._id}`, { replace: true })
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'সেভ করা যায়নি। আবার চেষ্টা করুন।' })
    } finally {
      setSaving(false)
    }
  }

  const goBack = () => {
    if (isDirty && !window.confirm('কিছু পরিবর্তন সেভ করা হয়নি। তবুও বের হবেন?')) return
    navigate('/admin/projects')
  }

  const totals = project.rooms.reduce(
    (t, r) => ({ images: t.images + r.images.length, videos: t.videos + r.videos.length }),
    { images: 0, videos: 0 },
  )

  if (loading) {
    return <div className="bg-white rounded-xl p-16 border border-gray-200 text-center text-gray-400">লোড হচ্ছে...</div>
  }

  return (
    <div className="max-w-6xl mx-auto pb-24">
      {/* উপরের বার */}
      <div className="sticky top-0 md:top-0 z-30 -mx-4 md:-mx-8 px-4 md:px-8 py-3 mb-6 bg-[#f4f4f5]/95 backdrop-blur border-b border-gray-200 flex flex-wrap items-center gap-3">
        <button onClick={goBack} className="flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-gray-900">
          <ArrowLeft size={16} /> সব প্রজেক্ট
        </button>
        <div className="flex-1 min-w-0">
          <h1 className="font-bold text-gray-900 truncate">{isNew ? 'নতুন প্রজেক্ট' : project.title || 'প্রজেক্ট এডিট'}</h1>
          <p className="text-xs text-gray-500">
            {project.rooms.length}টি রুম · {totals.images}টি ছবি · {totals.videos}টি ভিডিও
            {isDirty && <span className="ml-2 text-amber-600 font-semibold">● সেভ করা হয়নি</span>}
          </p>
        </div>
        {!isNew && project.published && project.slug && (
          <a
            href={`/projects/${project.slug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium border border-gray-200 bg-white hover:bg-gray-50"
          >
            <ExternalLink size={14} /> সাইটে দেখুন
          </a>
        )}
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-semibold disabled:opacity-60"
          style={{ backgroundColor: '#c9a84c', color: '#1a1a1a' }}
        >
          <Save size={16} /> {saving ? 'সেভ হচ্ছে...' : 'সেভ করুন'}
        </button>
      </div>

      {message && (
        <div
          className={`mb-6 p-3 rounded-lg text-sm flex items-start gap-2 ${
            message.type === 'error' ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-700'
          }`}
        >
          {message.type === 'error' ? <AlertTriangle size={16} className="mt-0.5" /> : <Check size={16} className="mt-0.5" />}
          <span className="flex-1">{message.text}</span>
          <button onClick={() => setMessage(null)}><X size={14} /></button>
        </div>
      )}

      {/* ১. মূল তথ্য */}
      <section className="bg-white rounded-xl border border-gray-200 p-5 md:p-6 mb-6">
        <h2 className="font-bold text-gray-900 mb-4">১. মূল তথ্য</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label className={labelCls}>প্রজেক্টের নাম *</label>
            <input className={inputCls} value={project.title} onChange={(e) => setField('title', e.target.value)} placeholder="যেমন: Square Hospital, Panthapath" />
          </div>
          <div>
            <label className={labelCls}>ক্যাটাগরি</label>
            <input className={inputCls} list="project-categories" value={project.category} onChange={(e) => setField('category', e.target.value)} />
            <datalist id="project-categories">
              {CATEGORY_SUGGESTIONS.map((c) => <option key={c} value={c} />)}
            </datalist>
          </div>
          <div>
            <label className={labelCls}>ক্লায়েন্ট</label>
            <input className={inputCls} value={project.client} onChange={(e) => setField('client', e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>লোকেশন</label>
            <input className={inputCls} value={project.location} onChange={(e) => setField('location', e.target.value)} placeholder="যেমন: পান্থপথ, ঢাকা" />
          </div>
          <div>
            <label className={labelCls}>আয়তন</label>
            <input className={inputCls} value={project.area} onChange={(e) => setField('area', e.target.value)} placeholder="যেমন: ১২,০০০ বর্গফুট" />
          </div>
          <div>
            <label className={labelCls}>সাল</label>
            <input className={inputCls} value={project.year} onChange={(e) => setField('year', e.target.value)} placeholder="2025" />
          </div>
          <div>
            <label className={labelCls}>কাজের সময়কাল</label>
            <input className={inputCls} value={project.duration} onChange={(e) => setField('duration', e.target.value)} placeholder="যেমন: ৬ মাস" />
          </div>
          <div className="md:col-span-2">
            <label className={labelCls}>সংক্ষিপ্ত বিবরণ (তালিকার কার্ডে দেখাবে)</label>
            <input className={inputCls} value={project.summary} onChange={(e) => setField('summary', e.target.value)} maxLength={200} />
          </div>
          <div className="md:col-span-2">
            <label className={labelCls}>বিস্তারিত বিবরণ</label>
            <textarea className={`${inputCls} min-h-28`} value={project.description} onChange={(e) => setField('description', e.target.value)} />
          </div>
          <div className="md:col-span-2">
            <label className={labelCls}>কী কী কাজ করা হয়েছে (কমা দিয়ে আলাদা করুন)</label>
            <input className={inputCls} value={project.scopeText} onChange={(e) => setField('scopeText', e.target.value)} placeholder="সিলিং, লাইটিং, ফার্নিচার, ফ্লোরিং" />
          </div>
        </div>

        <div className="flex flex-wrap gap-6 mt-5 pt-5 border-t border-gray-100">
          <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
            <input type="checkbox" checked={project.published} onChange={(e) => setField('published', e.target.checked)} />
            সাইটে দেখাবে (প্রকাশিত)
          </label>
          <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
            <input type="checkbox" checked={project.featured} onChange={(e) => setField('featured', e.target.checked)} />
            Featured (হোম পেজে দেখাবে)
          </label>
          <label className="flex items-center gap-2 text-sm text-gray-700">
            ক্রম
            <input type="number" className="w-20 px-2 py-1 rounded border border-gray-200 text-sm" value={project.order} onChange={(e) => setField('order', e.target.value)} />
            <span className="text-xs text-gray-400">(ছোট সংখ্যা আগে দেখাবে)</span>
          </label>
        </div>
      </section>

      {/* ২. কভার */}
      <section className="bg-white rounded-xl border border-gray-200 p-5 md:p-6 mb-6">
        <h2 className="font-bold text-gray-900 mb-1">২. কভার ছবি ও ভিডিও</h2>
        <p className="text-xs text-gray-500 mb-4">কভার ছবি না দিলে প্রথম রুমের প্রথম ছবিটা কভার হবে। যেকোনো ছবির ⭐ বাটনে চেপেও কভার বানানো যায়।</p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className={labelCls}>কভার ছবির লিংক</label>
            <div className="flex gap-2">
              <input className={inputCls} value={project.coverImage} onChange={(e) => setField('coverImage', e.target.value.trim())} placeholder="https://res.cloudinary.com/..." />
              <PickerButton onClick={() => setPicker({ title: 'কভার ছবি বাছাই করুন', accept: 'image', onPick: (files) => files[0] && setField('coverImage', files[0].url) })} />
            </div>
            <LinkHint url={project.coverImage} />
            {isHttpUrl(project.coverImage) && (
              <PreviewImage url={project.coverImage} className="mt-3 h-40 w-full rounded-lg" />
            )}
          </div>
          <div>
            <label className={labelCls}>কভার ভিডিওর লিংক (ঐচ্ছিক)</label>
            <div className="flex gap-2">
              <input className={inputCls} value={project.coverVideo} onChange={(e) => setField('coverVideo', e.target.value.trim())} placeholder="YouTube লিংক বা .mp4 লিংক" />
              <PickerButton onClick={() => setPicker({ title: 'কভার ভিডিও বাছাই করুন', accept: 'video', onPick: (files) => files[0] && setField('coverVideo', files[0].url) })} />
            </div>
            <VideoHint url={project.coverVideo} />
          </div>
        </div>
      </section>

      {/* ৩. রুম */}
      <section className="mb-6">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="font-bold text-gray-900">৩. রুম, ছবি ও ভিডিও</h2>
            <p className="text-xs text-gray-500 mt-0.5">ছবি টেনে এনে (drag) ক্রম বদলানো বা অন্য রুমে ফেলা যায়। মোবাইলে তীর আর "সরান" বাটন ব্যবহার করুন।</p>
          </div>
        </div>

        {project.rooms.length === 0 && (
          <div className="bg-white rounded-xl border border-dashed border-gray-300 p-10 text-center text-gray-500 text-sm mb-4">
            এখনো কোনো রুম নেই। নিচের বাটনে চেপে প্রথম রুম যোগ করুন (যেমন: রিসেপশন)।
          </div>
        )}

        <div className="space-y-5">
          {project.rooms.map((room, index) => (
            <RoomCard
              key={room._key}
              room={room}
              index={index}
              total={project.rooms.length}
              allRooms={project.rooms}
              collapsed={!!collapsed[room._key]}
              onToggle={() => setCollapsed((c) => ({ ...c, [room._key]: !c[room._key] }))}
              selectedKeys={selected[room._key] || []}
              coverImage={project.coverImage}
              actions={{
                updateRoom, moveRoom, deleteRoom, addMedia, updateMedia, removeMedia, shiftMedia, moveMedia,
                toggleSelect, clearSelection, selectAll,
                setCover: (url) => setField('coverImage', url),
                openPicker: setPicker,
              }}
            />
          ))}
        </div>

        <button
          onClick={addRoom}
          className="mt-5 w-full flex items-center justify-center gap-2 py-4 rounded-xl border-2 border-dashed border-gray-300 text-gray-600 font-semibold hover:border-[#c9a84c] hover:text-[#a8893a] bg-white"
        >
          <Plus size={18} /> নতুন রুম যোগ করুন
        </button>
      </section>

      <div className="flex justify-end gap-3">
        <Link to="/admin/projects" onClick={(e) => { e.preventDefault(); goBack() }} className="px-5 py-2.5 rounded-lg text-sm font-medium border border-gray-200 bg-white">
          বাতিল
        </Link>
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 px-6 py-2.5 rounded-lg text-sm font-semibold disabled:opacity-60"
          style={{ backgroundColor: '#c9a84c', color: '#1a1a1a' }}
        >
          <Save size={16} /> {saving ? 'সেভ হচ্ছে...' : 'সেভ করুন'}
        </button>
      </div>

      {picker && <MediaPickerModal {...picker} onClose={() => setPicker(null)} />}
    </div>
  )
}

// ================= একটা রুম =================
function RoomCard({ room, index, total, allRooms, collapsed, onToggle, selectedKeys, coverImage, actions }) {
  const [dragOver, setDragOver] = useState(false)
  const otherRooms = allRooms.filter((r) => r._key !== room._key)

  const handleDropOnGrid = (e) => {
    e.preventDefault()
    setDragOver(false)
    const data = readDrag(e)
    if (data) actions.moveMedia(data.roomKey, 'images', data.keys, room._key, null)
  }

  return (
    <div
      className={`bg-white rounded-xl border overflow-hidden ${dragOver ? 'border-[#c9a84c] ring-2 ring-[#c9a84c]/30' : 'border-gray-200'}`}
      onDragOver={(e) => { if (e.dataTransfer.types.includes('application/x-oria-media')) { e.preventDefault(); setDragOver(true) } }}
      onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setDragOver(false) }}
      onDrop={handleDropOnGrid}
    >
      {/* রুমের হেডার */}
      <div className="flex flex-wrap items-center gap-2 px-4 py-3 bg-gray-50 border-b border-gray-200">
        <span className="w-7 h-7 flex items-center justify-center rounded-full text-xs font-bold" style={{ backgroundColor: '#c9a84c', color: '#1a1a1a' }}>
          {index + 1}
        </span>
        <input
          value={room.name}
          onChange={(e) => actions.updateRoom(room._key, { name: e.target.value })}
          placeholder="রুমের নাম (যেমন: রিসেপশন)"
          className="flex-1 min-w-[160px] px-3 py-1.5 rounded-lg border border-gray-200 text-sm font-semibold outline-none focus:border-[#c9a84c]"
        />
        <span className="text-xs text-gray-500">{room.images.length} ছবি · {room.videos.length} ভিডিও</span>
        <div className="flex items-center gap-1">
          <IconBtn title="রুম উপরে নিন" disabled={index === 0} onClick={() => actions.moveRoom(index, -1)}><ChevronUp size={16} /></IconBtn>
          <IconBtn title="রুম নিচে নিন" disabled={index === total - 1} onClick={() => actions.moveRoom(index, 1)}><ChevronDown size={16} /></IconBtn>
          <IconBtn title={collapsed ? 'খুলুন' : 'ভাঁজ করুন'} onClick={onToggle}>
            <span className="text-xs font-semibold px-1">{collapsed ? 'খুলুন' : 'বন্ধ'}</span>
          </IconBtn>
          <IconBtn title="রুম ডিলিট" danger onClick={() => actions.deleteRoom(room)}><Trash2 size={15} /></IconBtn>
        </div>
      </div>

      {!collapsed && (
        <div className="p-4 space-y-5">
          <textarea
            value={room.description}
            onChange={(e) => actions.updateRoom(room._key, { description: e.target.value })}
            placeholder="এই রুমের ছোট বিবরণ (ঐচ্ছিক)"
            className={`${inputCls} min-h-16`}
          />

          {/* ছবি */}
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <h3 className="text-sm font-bold text-gray-800 flex items-center gap-1.5"><ImageIcon size={15} /> ছবি</h3>
              {room.images.length > 0 && (
                <button onClick={() => (selectedKeys.length === room.images.length ? actions.clearSelection(room._key) : actions.selectAll(room))} className="text-xs text-gray-500 hover:text-gray-800 underline">
                  {selectedKeys.length === room.images.length ? 'বাছাই বাতিল' : 'সব বাছাই'}
                </button>
              )}
            </div>

            {selectedKeys.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 mb-3 p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-sm">
                <span className="font-semibold text-amber-800">{selectedKeys.length}টি ছবি বাছাই করা</span>
                {otherRooms.length > 0 && (
                  <select
                    value=""
                    onChange={(e) => e.target.value && actions.moveMedia(room._key, 'images', selectedKeys, e.target.value)}
                    className="px-2 py-1 rounded border border-amber-300 bg-white text-xs"
                  >
                    <option value="">অন্য রুমে সরান →</option>
                    {otherRooms.map((r) => <option key={r._key} value={r._key}>{r.name || 'নামহীন রুম'}</option>)}
                  </select>
                )}
                <button
                  onClick={() => window.confirm(`${selectedKeys.length}টি ছবি মুছবেন?`) && actions.removeMedia(room._key, 'images', selectedKeys)}
                  className="px-2 py-1 rounded bg-red-600 text-white text-xs font-semibold"
                >
                  মুছুন
                </button>
                <button onClick={() => actions.clearSelection(room._key)} className="text-xs text-gray-600 underline">বাতিল</button>
              </div>
            )}

            {room.images.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                {room.images.map((img, i) => (
                  <ImageTile
                    key={img._key}
                    img={img}
                    index={i}
                    count={room.images.length}
                    room={room}
                    otherRooms={otherRooms}
                    isCover={coverImage === img.url}
                    selected={selectedKeys.includes(img._key)}
                    selectedKeys={selectedKeys}
                    actions={actions}
                  />
                ))}
              </div>
            ) : (
              <p className="text-xs text-gray-400 py-4 text-center border border-dashed border-gray-200 rounded-lg">
                এই রুমে এখনো ছবি নেই। নিচে লিংক পেস্ট করুন, অথবা অন্য রুম থেকে ছবি টেনে এখানে ফেলুন।
              </p>
            )}

            <PickerButton
              wide
              label="মিডিয়া লাইব্রেরি থেকে ছবি নিন"
              onClick={() => actions.openPicker({
                title: `"${room.name}" রুমে ছবি যোগ করুন`,
                accept: 'image',
                onPick: (files) => actions.addMedia(room._key, 'images', files.map((f) => f.url)),
              })}
            />
            <AddLinksBox
              kind="images"
              placeholder={'ছবির লিংক পেস্ট করুন — প্রতি লাইনে একটা\nhttps://res.cloudinary.com/.../image1.jpg\nhttps://res.cloudinary.com/.../image2.jpg'}
              buttonText="ছবি যোগ করুন"
              onAdd={(urls) => actions.addMedia(room._key, 'images', urls)}
            />
          </div>

          {/* ভিডিও */}
          <div className="pt-4 border-t border-gray-100">
            <h3 className="text-sm font-bold text-gray-800 flex items-center gap-1.5 mb-3"><Film size={15} /> ভিডিও</h3>
            {room.videos.length > 0 && (
              <div className="space-y-2 mb-3">
                {room.videos.map((v, i) => (
                  <VideoRow key={v._key} video={v} index={i} count={room.videos.length} room={room} otherRooms={otherRooms} actions={actions} />
                ))}
              </div>
            )}
            <PickerButton
              wide
              label="মিডিয়া লাইব্রেরি থেকে ভিডিও নিন"
              onClick={() => actions.openPicker({
                title: `"${room.name}" রুমে ভিডিও যোগ করুন`,
                accept: 'video',
                onPick: (files) => actions.addMedia(room._key, 'videos', files.map((f) => f.url)),
              })}
            />
            <AddLinksBox
              kind="videos"
              placeholder="YouTube, Vimeo বা Cloudinary .mp4 লিংক — প্রতি লাইনে একটা"
              buttonText="ভিডিও যোগ করুন"
              onAdd={(urls) => actions.addMedia(room._key, 'videos', urls)}
            />
          </div>
        </div>
      )}
    </div>
  )
}

// ================= একটা ছবি =================
function ImageTile({ img, index, count, room, otherRooms, isCover, selected, selectedKeys, actions }) {
  const [editing, setEditing] = useState(false)
  const [draftUrl, setDraftUrl] = useState(img.url)
  const [broken, setBroken] = useState(false)
  const [dropBefore, setDropBefore] = useState(false)
  const warning = linkWarning(img.url)

  const saveUrl = () => {
    const url = draftUrl.trim()
    if (!isHttpUrl(url)) return
    actions.updateMedia(room._key, 'images', img._key, { url })
    if (isCover) actions.setCover(url)
    setBroken(false)
    setEditing(false)
  }

  const onDragStart = (e) => {
    // বাছাই করা ছবি টানলে বাছাই করা সবগুলো একসাথে সরবে
    const keys = selected ? selectedKeys : [img._key]
    e.dataTransfer.setData('application/x-oria-media', JSON.stringify({ roomKey: room._key, keys }))
    e.dataTransfer.effectAllowed = 'move'
  }

  const onDrop = (e) => {
    e.preventDefault()
    e.stopPropagation()
    setDropBefore(false)
    const data = readDrag(e)
    if (data) actions.moveMedia(data.roomKey, 'images', data.keys, room._key, img._key)
  }

  return (
    <div
      draggable={!editing}
      onDragStart={onDragStart}
      onDragOver={(e) => { if (e.dataTransfer.types.includes('application/x-oria-media')) { e.preventDefault(); e.stopPropagation(); setDropBefore(true) } }}
      onDragLeave={() => setDropBefore(false)}
      onDrop={onDrop}
      className={`relative rounded-lg border bg-white overflow-hidden transition ${
        selected ? 'border-[#c9a84c] ring-2 ring-[#c9a84c]/40' : broken || warning ? 'border-red-300' : 'border-gray-200'
      } ${dropBefore ? 'outline outline-2 outline-offset-2 outline-[#c9a84c]' : ''}`}
    >
      <div className="relative aspect-[4/3] bg-gray-100 group">
        {broken ? (
          <div className="w-full h-full flex flex-col items-center justify-center text-red-500 text-xs gap-1 p-2 text-center">
            <AlertTriangle size={18} /> ছবি লোড হয়নি — লিংক ঠিক করুন
          </div>
        ) : (
          <img src={optimizedImage(img.url, 400)} alt={img.caption || ''} className="w-full h-full object-cover" loading="lazy" onError={() => setBroken(true)} draggable={false} />
        )}

        <label className="absolute top-1.5 left-1.5 bg-white/90 rounded p-1 cursor-pointer shadow-sm" title="বাছাই করুন">
          <input type="checkbox" checked={selected} onChange={() => actions.toggleSelect(room._key, img._key)} className="block" />
        </label>
        <span className="absolute top-1.5 right-1.5 bg-black/60 text-white rounded px-1.5 py-0.5 text-[10px] flex items-center gap-1 cursor-grab" title="টেনে সরান">
          <GripVertical size={10} /> {index + 1}
        </span>
        {isCover && (
          <span className="absolute bottom-1.5 left-1.5 text-[10px] font-bold px-1.5 py-0.5 rounded flex items-center gap-1" style={{ backgroundColor: '#c9a84c', color: '#1a1a1a' }}>
            <Star size={10} /> কভার
          </span>
        )}
      </div>

      <div className="p-2 space-y-1.5">
        {editing ? (
          <div className="space-y-1.5">
            <input value={draftUrl} onChange={(e) => setDraftUrl(e.target.value)} className="w-full px-2 py-1 rounded border border-gray-200 text-xs" autoFocus />
            <div className="flex gap-1">
              <button onClick={saveUrl} disabled={!isHttpUrl(draftUrl)} className="flex-1 py-1 rounded text-xs font-semibold bg-gray-900 text-white disabled:opacity-40">ঠিক আছে</button>
              <button onClick={() => { setDraftUrl(img.url); setEditing(false) }} className="flex-1 py-1 rounded text-xs bg-gray-100">বাতিল</button>
            </div>
          </div>
        ) : (
          <input
            value={img.caption}
            onChange={(e) => actions.updateMedia(room._key, 'images', img._key, { caption: e.target.value })}
            placeholder="ক্যাপশন (ঐচ্ছিক)"
            className="w-full px-2 py-1 rounded border border-gray-200 text-xs outline-none focus:border-[#c9a84c]"
          />
        )}

        {warning && <p className="text-[10px] text-red-600 leading-tight">{warning}</p>}

        <div className="flex items-center justify-between gap-1">
          <div className="flex gap-0.5">
            <IconBtn small title="আগে নিন" disabled={index === 0} onClick={() => actions.shiftMedia(room._key, 'images', index, -1)}><ArrowLeft size={13} /></IconBtn>
            <IconBtn small title="পরে নিন" disabled={index === count - 1} onClick={() => actions.shiftMedia(room._key, 'images', index, 1)}><ArrowRight size={13} /></IconBtn>
          </div>
          <div className="flex gap-0.5">
            <IconBtn small title="কভার বানান" active={isCover} onClick={() => actions.setCover(img.url)}><Star size={13} /></IconBtn>
            <IconBtn small title="লিংক বদলান" onClick={() => { setDraftUrl(img.url); setEditing(true) }}><Pencil size={13} /></IconBtn>
            <IconBtn small danger title="মুছুন" onClick={() => actions.removeMedia(room._key, 'images', [img._key])}><Trash2 size={13} /></IconBtn>
          </div>
        </div>

        {otherRooms.length > 0 && (
          <div className="relative">
            <FolderInput size={12} className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
            <select
              value=""
              onChange={(e) => e.target.value && actions.moveMedia(room._key, 'images', [img._key], e.target.value)}
              className="w-full pl-6 pr-1 py-1 rounded border border-gray-200 text-[11px] text-gray-600 bg-white"
            >
              <option value="">অন্য রুমে সরান</option>
              {otherRooms.map((r) => <option key={r._key} value={r._key}>{r.name || 'নামহীন রুম'}</option>)}
            </select>
          </div>
        )}
      </div>
    </div>
  )
}

// ================= একটা ভিডিও =================
function VideoRow({ video, index, count, room, otherRooms, actions }) {
  const [editing, setEditing] = useState(false)
  const [draftUrl, setDraftUrl] = useState(video.url)
  const parsed = parseVideo(video.url)

  const saveUrl = () => {
    if (!isHttpUrl(draftUrl.trim())) return
    actions.updateMedia(room._key, 'videos', video._key, { url: draftUrl.trim() })
    setEditing(false)
  }

  return (
    <div className={`flex flex-col sm:flex-row gap-3 p-2.5 rounded-lg border ${parsed ? 'border-gray-200' : 'border-red-300'} bg-white`}>
      <div className="w-full sm:w-36 aspect-video rounded bg-gray-900 overflow-hidden flex items-center justify-center shrink-0">
        {parsed?.thumbnail ? (
          <img src={parsed.thumbnail} alt="" className="w-full h-full object-cover" />
        ) : (
          <Film size={22} className="text-gray-500" />
        )}
      </div>
      <div className="flex-1 min-w-0 space-y-1.5">
        {editing ? (
          <div className="flex gap-1">
            <input value={draftUrl} onChange={(e) => setDraftUrl(e.target.value)} className="flex-1 px-2 py-1 rounded border border-gray-200 text-xs" autoFocus />
            <button onClick={saveUrl} disabled={!isHttpUrl(draftUrl)} className="px-2 rounded bg-gray-900 text-white text-xs disabled:opacity-40">ঠিক আছে</button>
            <button onClick={() => { setDraftUrl(video.url); setEditing(false) }} className="px-2 rounded bg-gray-100 text-xs">বাতিল</button>
          </div>
        ) : (
          <a href={video.url} target="_blank" rel="noopener noreferrer" className="block text-xs text-blue-600 truncate hover:underline">{video.url}</a>
        )}
        {!parsed && <p className="text-[11px] text-red-600">এই লিংক থেকে ভিডিও চালানো যাবে না। YouTube, Vimeo বা .mp4 লিংক দিন।</p>}
        <input
          value={video.caption}
          onChange={(e) => actions.updateMedia(room._key, 'videos', video._key, { caption: e.target.value })}
          placeholder="ভিডিওর শিরোনাম (ঐচ্ছিক)"
          className="w-full px-2 py-1 rounded border border-gray-200 text-xs outline-none focus:border-[#c9a84c]"
        />
        <div className="flex flex-wrap items-center gap-1">
          <IconBtn small title="উপরে" disabled={index === 0} onClick={() => actions.shiftMedia(room._key, 'videos', index, -1)}><ChevronUp size={13} /></IconBtn>
          <IconBtn small title="নিচে" disabled={index === count - 1} onClick={() => actions.shiftMedia(room._key, 'videos', index, 1)}><ChevronDown size={13} /></IconBtn>
          <IconBtn small title="লিংক বদলান" onClick={() => { setDraftUrl(video.url); setEditing(true) }}><Pencil size={13} /></IconBtn>
          <IconBtn small danger title="মুছুন" onClick={() => actions.removeMedia(room._key, 'videos', [video._key])}><Trash2 size={13} /></IconBtn>
          {otherRooms.length > 0 && (
            <select
              value=""
              onChange={(e) => e.target.value && actions.moveMedia(room._key, 'videos', [video._key], e.target.value)}
              className="ml-1 px-1 py-0.5 rounded border border-gray-200 text-[11px] text-gray-600 bg-white"
            >
              <option value="">অন্য রুমে সরান</option>
              {otherRooms.map((r) => <option key={r._key} value={r._key}>{r.name || 'নামহীন রুম'}</option>)}
            </select>
          )}
        </div>
      </div>
    </div>
  )
}

// ================= লিংক পেস্ট করার বক্স =================
function AddLinksBox({ kind, placeholder, buttonText, onAdd }) {
  const [text, setText] = useState('')
  const [problems, setProblems] = useState([])

  const handleAdd = () => {
    const links = splitLinks(text)
    if (!links.length) return
    const good = []
    const bad = []
    links.forEach((url) => {
      if (!isHttpUrl(url)) bad.push({ url, reason: 'সঠিক লিংক নয়' })
      else if (kind === 'videos' && !parseVideo(url)) bad.push({ url, reason: 'ভিডিও লিংক চেনা যায়নি' })
      else good.push(url)
    })
    if (good.length) onAdd(good)
    setProblems(bad)
    setText(bad.map((b) => b.url).join('\n'))
  }

  const count = splitLinks(text).length

  return (
    <div className="mt-3">
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={placeholder}
        rows={2}
        className="w-full px-3 py-2 rounded-lg border border-dashed border-gray-300 text-xs font-mono outline-none focus:border-[#c9a84c] bg-gray-50"
      />
      {problems.length > 0 && (
        <div className="text-[11px] text-red-600 mt-1">
          {problems.length}টি লিংক যোগ হয়নি ({problems[0].reason})। ঠিক করে আবার চাপুন।
        </div>
      )}
      <button
        onClick={handleAdd}
        disabled={!count}
        className="mt-1.5 flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-gray-900 text-white disabled:opacity-40"
      >
        <Plus size={13} /> {buttonText}{count > 1 ? ` (${count}টি)` : ''}
      </button>
    </div>
  )
}

// ================= ছোট সাহায্যকারী কম্পোনেন্ট =================
function PickerButton({ onClick, label = 'লাইব্রেরি', wide }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center justify-center gap-1.5 rounded-lg text-xs font-semibold border border-[#c9a84c] text-[#8a6f2a] bg-amber-50 hover:bg-amber-100 shrink-0 ${
        wide ? 'mt-3 w-full py-2.5' : 'px-3'
      }`}
    >
      <FolderOpen size={14} /> {label}
    </button>
  )
}

function IconBtn({ children, onClick, title, disabled, danger, active, small }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      disabled={disabled}
      className={`${small ? 'p-1' : 'p-1.5'} rounded-md transition disabled:opacity-30 disabled:cursor-not-allowed ${
        danger ? 'text-red-500 hover:bg-red-50' : active ? 'text-[#a8893a] bg-amber-50' : 'text-gray-500 hover:bg-gray-100 hover:text-gray-900'
      }`}
    >
      {children}
    </button>
  )
}

function PreviewImage({ url, className }) {
  const [broken, setBroken] = useState(false)
  useEffect(() => setBroken(false), [url])
  if (broken) {
    return <div className={`${className} bg-red-50 text-red-500 text-xs flex items-center justify-center gap-1`}><AlertTriangle size={14} /> ছবি লোড হয়নি</div>
  }
  return <img src={optimizedImage(url, 800)} alt="" className={`${className} object-cover bg-gray-100`} onError={() => setBroken(true)} />
}

function LinkHint({ url }) {
  const w = linkWarning(url)
  return w ? <p className="text-[11px] text-red-600 mt-1">{w}</p> : null
}

function VideoHint({ url }) {
  if (!url) return null
  return parseVideo(url)
    ? <p className="text-[11px] text-green-600 mt-1">✓ ভিডিও লিংক চেনা গেছে</p>
    : <p className="text-[11px] text-red-600 mt-1">এই লিংক থেকে ভিডিও চালানো যাবে না। YouTube, Vimeo বা .mp4 লিংক দিন।</p>
}

// drag করা ছবির তথ্য পড়ে
function readDrag(e) {
  try {
    const data = JSON.parse(e.dataTransfer.getData('application/x-oria-media') || 'null')
    return data && Array.isArray(data.keys) && data.keys.length ? data : null
  } catch {
    return null
  }
}

export default AdminProjectEditor
