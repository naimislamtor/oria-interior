import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Pencil, Trash2, Star, RefreshCw, EyeOff, ExternalLink, Search } from 'lucide-react'
import axiosInstance from '../../api/axiosInstance'
import { useAdminAuth } from '../../context/AdminAuthContext'
import { optimizedImage } from '../../utils/media'

function AdminProjects() {
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [error, setError] = useState('')
  const { token } = useAdminAuth()

  const fetchProjects = async () => {
    setLoading(true)
    setError('')
    try {
      const res = await axiosInstance.get('/api/projects/admin/all', {
        headers: { Authorization: `Bearer ${token}` },
      })
      setProjects(res.data.data || [])
    } catch (err) {
      setError(err.response?.data?.message || 'প্রজেক্ট লোড করা যায়নি।')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchProjects()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

  const handleDelete = async (project) => {
    if (!window.confirm(`"${project.title}" প্রজেক্টটা ডিলিট করবেন? এর সব রুম, ছবি আর ভিডিওর লিংক মুছে যাবে।`)) return
    try {
      await axiosInstance.delete(`/api/projects/${project._id}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      setProjects((list) => list.filter((p) => p._id !== project._id))
    } catch (err) {
      alert(err.response?.data?.message || 'ডিলিট করা যায়নি।')
    }
  }

  const q = search.trim().toLowerCase()
  const filtered = q
    ? projects.filter((p) => [p.title, p.category, p.location, p.client].some((v) => (v || '').toLowerCase().includes(q)))
    : projects

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">প্রজেক্ট (Projects)</h1>
          <p className="text-sm text-gray-500 mt-1">প্রতিটা প্রজেক্টে রুম অনুযায়ী ছবি আর ভিডিও সাজান</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={fetchProjects}
            className="flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium border border-gray-200 bg-white hover:bg-gray-50"
          >
            <RefreshCw size={16} /> রিফ্রেশ
          </button>
          <Link
            to="/admin/projects/new"
            className="flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold"
            style={{ backgroundColor: '#c9a84c', color: '#1a1a1a' }}
          >
            <Plus size={16} /> নতুন প্রজেক্ট
          </Link>
        </div>
      </div>

      <div className="relative mb-6 max-w-md">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="নাম, ক্যাটাগরি বা লোকেশন দিয়ে খুঁজুন..."
          className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-gray-200 bg-white text-sm outline-none focus:border-[#c9a84c]"
        />
      </div>

      {error && <div className="mb-4 p-3 rounded-lg bg-red-50 text-red-600 text-sm">{error}</div>}

      {loading ? (
        <div className="bg-white rounded-xl p-16 border border-gray-200 text-center text-gray-400">লোড হচ্ছে...</div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-xl p-16 border border-gray-200 text-center text-gray-400">
          {projects.length === 0 ? 'এখনো কোনো প্রজেক্ট নেই। "নতুন প্রজেক্ট" বাটনে চেপে শুরু করুন।' : 'কিছু পাওয়া যায়নি।'}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((p) => (
            <div key={p._id} className="bg-white rounded-xl border border-gray-200 overflow-hidden flex flex-col">
              <div className="relative h-44 bg-gray-100">
                {p.coverImage ? (
                  <img src={optimizedImage(p.coverImage, 600)} alt={p.title} className="w-full h-full object-cover" loading="lazy" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-gray-400 text-sm">কভার ছবি নেই</div>
                )}
                <div className="absolute top-2 left-2 flex gap-1.5">
                  {p.featured && (
                    <span className="flex items-center gap-1 text-xs font-bold px-2 py-1 rounded-full" style={{ backgroundColor: '#c9a84c', color: '#1a1a1a' }}>
                      <Star size={11} /> Featured
                    </span>
                  )}
                  {!p.published && (
                    <span className="flex items-center gap-1 text-xs font-bold px-2 py-1 rounded-full bg-gray-800 text-white">
                      <EyeOff size={11} /> লুকানো
                    </span>
                  )}
                </div>
              </div>
              <div className="p-4 flex-1 flex flex-col">
                <p className="text-xs font-semibold uppercase" style={{ color: '#c9a84c' }}>{p.category}</p>
                <h3 className="font-bold text-gray-900 mt-0.5">{p.title}</h3>
                <p className="text-xs text-gray-500 mt-1">{[p.location, p.year].filter(Boolean).join(' · ')}</p>
                <p className="text-xs text-gray-600 mt-3">
                  {p.roomCount}টি রুম · {p.imageCount}টি ছবি · {p.videoCount}টি ভিডিও
                </p>
                <div className="flex gap-2 mt-4 pt-4 border-t border-gray-100">
                  <Link
                    to={`/admin/projects/${p._id}`}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-sm font-medium bg-gray-100 hover:bg-gray-200 text-gray-800"
                  >
                    <Pencil size={14} /> এডিট
                  </Link>
                  {p.published && (
                    <a
                      href={`/projects/${p.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="সাইটে দেখুন"
                      className="px-3 flex items-center rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700"
                    >
                      <ExternalLink size={14} />
                    </a>
                  )}
                  <button
                    onClick={() => handleDelete(p)}
                    title="ডিলিট"
                    className="px-3 flex items-center rounded-lg bg-red-50 hover:bg-red-100 text-red-600"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default AdminProjects
