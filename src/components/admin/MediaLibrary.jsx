import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { createPortal } from 'react-dom'
import {
  Folder, FolderPlus, Upload, RefreshCw, ChevronRight, Home, Trash2, Copy, Check, X, Search,
  Play, ExternalLink, AlertTriangle, Loader2, Image as ImageIcon, Film, CheckSquare, Square,
} from 'lucide-react'
import axiosInstance from '../../api/axiosInstance'
import { useAdminAuth } from '../../context/AdminAuthContext'
import { thumbUrl, formatBytes, copyText } from '../../utils/media'

const ROOT = 'oria-interior'
const LAST_PATH_KEY = 'oria_media_last_path'
// Cloudinary Free প্ল্যানের সীমা
const MAX_IMAGE_BYTES = 10 * 1024 * 1024
const MAX_VIDEO_BYTES = 100 * 1024 * 1024
const PARALLEL_UPLOADS = 3

const folderLabel = (path) => (path === ROOT ? 'হোম' : path.split('/').pop())

/**
 * Google Drive-এর মতো Cloudinary ফাইল ব্রাউজার।
 * mode="page"  → অ্যাডমিনের মিডিয়া পেজ: ছবিতে ক্লিক করলে বিস্তারিত আর লিংক দেখায়
 * mode="picker" → প্রজেক্ট এডিটর থেকে ছবি/ভিডিও বাছাই করার জন্য: ক্লিক করলে বাছাই হয়
 */
function MediaLibrary({ mode = 'page', accept = 'all', onPick, pickLabel = 'যোগ করুন' }) {
  const { token } = useAdminAuth()
  const headers = useMemo(() => ({ Authorization: `Bearer ${token}` }), [token])

  const [path, setPath] = useState(() => {
    const saved = localStorage.getItem(LAST_PATH_KEY)
    return saved && saved.startsWith(ROOT) ? saved : ROOT
  })
  const [folders, setFolders] = useState([])
  const [files, setFiles] = useState([])
  const [cursor, setCursor] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState([]) // public_id-এর তালিকা
  const [detail, setDetail] = useState(null)
  const [uploads, setUploads] = useState([]) // { id, name, progress, status, error }
  const [dragging, setDragging] = useState(false)
  const [stats, setStats] = useState(null)
  const fileInput = useRef(null)
  const loadId = useRef(0)
  const pathRef = useRef(path)
  useEffect(() => { pathRef.current = path }, [path])

  const showNotice = (text) => {
    setNotice(text)
    setTimeout(() => setNotice((n) => (n === text ? '' : n)), 3000)
  }

  const load = useCallback(async (target) => {
    const myLoad = ++loadId.current
    setLoading(true)
    setError('')
    setSelected([])
    try {
      const res = await axiosInstance.get('/api/media/browse', { params: { path: target }, headers })
      if (myLoad !== loadId.current) return
      setFolders(res.data.data.folders || [])
      setFiles(res.data.data.files || [])
      setCursor(res.data.data.next_cursor)
      localStorage.setItem(LAST_PATH_KEY, target)
    } catch (err) {
      if (myLoad !== loadId.current) return
      setError(err.response?.data?.message || 'লোড করা যায়নি। ইন্টারনেট সংযোগ দেখুন।')
      setFolders([])
      setFiles([])
      if (err.response?.status === 404 && target !== ROOT) setPath(ROOT)
    } finally {
      if (myLoad === loadId.current) setLoading(false)
    }
  }, [headers])

  const loadStats = useCallback(() => {
    axiosInstance.get('/api/media/usage-stats', { headers }).then((r) => setStats(r.data.data)).catch(() => {})
  }, [headers])

  useEffect(() => { load(path) }, [path, load])
  useEffect(() => { loadStats() }, [loadStats])

  const loadMore = async () => {
    setLoadingMore(true)
    try {
      const res = await axiosInstance.get('/api/media/browse', { params: { path, cursor }, headers })
      setFiles((f) => [...f, ...(res.data.data.files || [])])
      setCursor(res.data.data.next_cursor)
    } catch (err) {
      setError(err.response?.data?.message || 'আরও ফাইল লোড করা যায়নি।')
    } finally {
      setLoadingMore(false)
    }
  }

  // ---------- ফোল্ডার ----------
  const createFolder = async () => {
    const name = window.prompt('নতুন ফোল্ডারের নাম (যেমন প্রজেক্টের নাম):')
    if (!name || !name.trim()) return
    try {
      const res = await axiosInstance.post('/api/media/folders', { parent: path, name: name.trim() }, { headers })
      setPath(res.data.data.path)
    } catch (err) {
      setError(err.response?.data?.message || 'ফোল্ডার তৈরি করা যায়নি।')
    }
  }

  const deleteFolder = async (folder) => {
    if (!window.confirm(`"${folder.name}" ফোল্ডার আর এর ভেতরের সব ছবি/ভিডিও Cloudinary থেকে চিরতরে মুছে যাবে। এগুলো কোনো প্রজেক্টে ব্যবহার হলে সেখানে ছবি ভেঙে যাবে।\n\nমুছবেন?`)) return
    try {
      const res = await axiosInstance.delete('/api/media/folders', { params: { path: folder.path }, headers })
      setFolders((list) => list.filter((f) => f.path !== folder.path))
      showNotice(res.data.message)
      loadStats()
    } catch (err) {
      setError(err.response?.data?.message || 'ফোল্ডার মোছা যায়নি।')
    }
  }

  // ---------- আপলোড ----------
  const updateUpload = (id, patch) => setUploads((list) => list.map((u) => (u.id === id ? { ...u, ...patch } : u)))

  const uploadOne = (file, signed, id) =>
    new Promise((resolve) => {
      const form = new FormData()
      form.append('file', file)
      ;['api_key', 'timestamp', 'signature', 'asset_folder', 'use_asset_folder_as_public_id_prefix', 'use_filename', 'unique_filename', 'transformation']
        .forEach((k) => signed[k] !== undefined && form.append(k, signed[k]))

      const xhr = new XMLHttpRequest()
      xhr.open('POST', signed.upload_url)
      xhr.upload.onprogress = (e) => e.lengthComputable && updateUpload(id, { progress: Math.round((e.loaded / e.total) * 100) })
      xhr.onload = () => {
        let data = {}
        try { data = JSON.parse(xhr.responseText) } catch { /* ignore */ }
        if (xhr.status >= 200 && xhr.status < 300) {
          updateUpload(id, { status: 'done', progress: 100 })
          resolve({
            public_id: data.public_id, resource_type: data.resource_type, format: data.format, url: data.secure_url,
            bytes: data.bytes, width: data.width, height: data.height, duration: data.duration,
            name: data.display_name || data.original_filename, created_at: data.created_at,
          })
        } else {
          updateUpload(id, { status: 'error', error: data.error?.message || `আপলোড হয়নি (${xhr.status})` })
          resolve(null)
        }
      }
      xhr.onerror = () => { updateUpload(id, { status: 'error', error: 'নেটওয়ার্ক সমস্যা' }); resolve(null) }
      xhr.send(form)
    })

  const startUpload = async (fileList) => {
    const targetPath = path
    const items = Array.from(fileList).map((file) => {
      const kind = file.type.startsWith('video/') ? 'video' : file.type.startsWith('image/') ? 'image' : null
      const limit = kind === 'video' ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES
      let problem = ''
      if (!kind) problem = 'শুধু ছবি বা ভিডিও আপলোড করা যায়'
      else if (file.size > limit) problem = `ফাইল অনেক বড় (সর্বোচ্চ ${formatBytes(limit)})`
      return { file, kind, id: Math.random().toString(36).slice(2), problem }
    })
    if (!items.length) return

    setUploads((list) => [
      ...list.filter((u) => u.status === 'uploading'),
      ...items.map((i) => ({ id: i.id, name: i.file.name, progress: 0, status: i.problem ? 'error' : 'uploading', error: i.problem })),
    ])

    const ok = items.filter((i) => !i.problem)
    const signatures = {}
    try {
      for (const kind of new Set(ok.map((i) => i.kind))) {
        const res = await axiosInstance.post('/api/media/sign', { path: targetPath, kind }, { headers })
        signatures[kind] = res.data.data
      }
    } catch (err) {
      ok.forEach((i) => updateUpload(i.id, { status: 'error', error: err.response?.data?.message || 'অনুমতি পাওয়া যায়নি' }))
      return
    }

    // একসাথে ৩টা করে আপলোড হয়
    const queue = [...ok]
    const uploaded = []
    const worker = async () => {
      while (queue.length) {
        const item = queue.shift()
        const result = await uploadOne(item.file, signatures[item.kind], item.id)
        if (result) {
          uploaded.push(result)
          if (pathRef.current === targetPath) setFiles((f) => [result, ...f])
        }
      }
    }
    await Promise.all(Array.from({ length: Math.min(PARALLEL_UPLOADS, queue.length) }, worker))
    if (uploaded.length) {
      showNotice(`${uploaded.length}টি ফাইল আপলোড হয়েছে।`)
      loadStats()
    }
    // সফলগুলো কিছুক্ষণ পর তালিকা থেকে সরে যায়
    setTimeout(() => setUploads((list) => list.filter((u) => u.status !== 'done')), 4000)
  }

  const onDrop = (e) => {
    e.preventDefault()
    setDragging(false)
    if (e.dataTransfer.files?.length) startUpload(e.dataTransfer.files)
  }

  // ---------- বাছাই, কপি, ডিলিট ----------
  const q = search.trim().toLowerCase()
  const visibleFiles = files.filter(
    (f) =>
      (accept === 'all' || f.resource_type === accept) &&
      (!q || (f.name || '').toLowerCase().includes(q) || f.public_id.toLowerCase().includes(q)),
  )
  const selectedFiles = files.filter((f) => selected.includes(f.public_id))

  const toggle = (id) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))
  const allSelected = visibleFiles.length > 0 && visibleFiles.every((f) => selected.includes(f.public_id))

  const copyLinks = async (list) => {
    const ok = await copyText(list.map((f) => f.url).join('\n'))
    showNotice(ok ? `${list.length}টি লিংক কপি হয়েছে।` : 'কপি করা যায়নি।')
  }

  const deleteFiles = async (list) => {
    if (!list.length) return
    try {
      const items = list.map((f) => ({ public_id: f.public_id, resource_type: f.resource_type }))
      const usage = (await axiosInstance.post('/api/media/usage', { items }, { headers })).data.data || {}
      const used = Object.entries(usage)
      let message = `${list.length}টি ফাইল Cloudinary থেকে চিরতরে মুছে যাবে।`
      if (used.length) {
        message += `\n\n⚠️ এর মধ্যে ${used.length}টি ফাইল সাইটে ব্যবহার হচ্ছে, মুছলে সেখানে ছবি ভেঙে যাবে:\n` +
          used.slice(0, 8).map(([id, where]) => `• ${id.split('/').pop()} → ${where.join(', ')}`).join('\n')
      }
      if (!window.confirm(`${message}\n\nমুছবেন?`)) return
      const res = await axiosInstance.post('/api/media/delete', { items }, { headers })
      const gone = new Set(list.map((f) => f.public_id))
      setFiles((f) => f.filter((x) => !gone.has(x.public_id)))
      setSelected((s) => s.filter((id) => !gone.has(id)))
      setDetail(null)
      showNotice(res.data.message)
      loadStats()
    } catch (err) {
      setError(err.response?.data?.message || 'মোছা যায়নি।')
    }
  }

  const openFile = (file) => (mode === 'picker' ? toggle(file.public_id) : setDetail(file))

  const breadcrumbs = path.split('/').map((_, i, arr) => arr.slice(0, i + 1).join('/'))
  const uploading = uploads.some((u) => u.status === 'uploading')

  return (
    <div
      className="relative"
      onDragOver={(e) => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); setDragging(true) } }}
      onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setDragging(false) }}
      onDrop={onDrop}
    >
      {dragging && (
        <div className="absolute inset-0 z-20 rounded-xl border-4 border-dashed border-[#c9a84c] bg-[#c9a84c]/10 flex items-center justify-center pointer-events-none">
          <div className="bg-white rounded-xl px-6 py-4 shadow-lg text-center">
            <Upload className="mx-auto mb-2" style={{ color: '#c9a84c' }} />
            <p className="font-semibold text-gray-800">এখানে ছেড়ে দিন</p>
            <p className="text-xs text-gray-500">"{folderLabel(path)}" ফোল্ডারে আপলোড হবে</p>
          </div>
        </div>
      )}

      {/* টুলবার */}
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <nav className="flex items-center flex-wrap gap-0.5 text-sm flex-1 min-w-[200px]">
          {breadcrumbs.map((p, i) => (
            <span key={p} className="flex items-center gap-0.5">
              {i > 0 && <ChevronRight size={14} className="text-gray-400" />}
              <button
                onClick={() => setPath(p)}
                className={`px-2 py-1 rounded-md flex items-center gap-1 ${i === breadcrumbs.length - 1 ? 'font-bold text-gray-900' : 'text-gray-500 hover:bg-gray-100'}`}
              >
                {i === 0 && <Home size={14} />} {folderLabel(p)}
              </button>
            </span>
          ))}
        </nav>
        <div className="relative">
          <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="এই ফোল্ডারে খুঁজুন" className="pl-8 pr-2 py-2 w-44 rounded-lg border border-gray-200 text-sm outline-none focus:border-[#c9a84c] bg-white" />
        </div>
        <button onClick={() => load(path)} title="রিফ্রেশ" className="p-2 rounded-lg border border-gray-200 bg-white hover:bg-gray-50"><RefreshCw size={16} className={loading ? 'animate-spin' : ''} /></button>
        <button onClick={createFolder} className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 text-sm font-medium"><FolderPlus size={16} /> নতুন ফোল্ডার</button>
        <button onClick={() => fileInput.current?.click()} className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold" style={{ backgroundColor: '#c9a84c', color: '#1a1a1a' }}>
          <Upload size={16} /> আপলোড
        </button>
        <input
          ref={fileInput}
          type="file"
          multiple
          accept={accept === 'video' ? 'video/*' : accept === 'image' ? 'image/*' : 'image/*,video/*'}
          className="hidden"
          onChange={(e) => { startUpload(e.target.files); e.target.value = '' }}
        />
      </div>

      {mode === 'page' && stats && <UsageBar stats={stats} />}

      {error && (
        <div className="mb-4 p-3 rounded-lg bg-red-50 text-red-700 text-sm flex items-start gap-2">
          <AlertTriangle size={16} className="mt-0.5 shrink-0" /> <span className="flex-1">{error}</span>
          <button onClick={() => setError('')}><X size={14} /></button>
        </div>
      )}
      {notice && <div className="mb-4 p-3 rounded-lg bg-green-50 text-green-700 text-sm flex items-center gap-2"><Check size={16} /> {notice}</div>}

      {/* আপলোডের অগ্রগতি */}
      {uploads.length > 0 && (
        <div className="mb-4 bg-white rounded-xl border border-gray-200 p-3 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-gray-600">
            <span>{uploading ? 'আপলোড হচ্ছে...' : 'আপলোড'}</span>
            {!uploading && <button onClick={() => setUploads([])} className="text-gray-400 hover:text-gray-700"><X size={14} /></button>}
          </div>
          {uploads.map((u) => (
            <div key={u.id} className="text-xs">
              <div className="flex justify-between gap-2 mb-1">
                <span className="truncate text-gray-700">{u.name}</span>
                <span className={u.status === 'error' ? 'text-red-600 shrink-0' : 'text-gray-500 shrink-0'}>
                  {u.status === 'error' ? u.error : u.status === 'done' ? '✓ সম্পন্ন' : `${u.progress}%`}
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-gray-100 overflow-hidden">
                <div className={`h-full transition-all ${u.status === 'error' ? 'bg-red-400' : u.status === 'done' ? 'bg-green-500' : 'bg-[#c9a84c]'}`} style={{ width: `${u.status === 'error' ? 100 : u.progress}%` }} />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* বাছাই করা ফাইলের বার */}
      {selected.length > 0 && (
        <div className="sticky top-2 z-10 mb-4 flex flex-wrap items-center gap-2 p-2.5 rounded-xl bg-gray-900 text-white text-sm shadow-lg">
          <span className="font-semibold px-1">{selected.length}টি বাছাই করা</span>
          {mode === 'picker' ? (
            <button onClick={() => onPick?.(selectedFiles)} className="px-3 py-1.5 rounded-lg font-semibold" style={{ backgroundColor: '#c9a84c', color: '#1a1a1a' }}>
              {pickLabel} ({selected.length})
            </button>
          ) : (
            <>
              <button onClick={() => copyLinks(selectedFiles)} className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20"><Copy size={14} /> লিংক কপি</button>
              <button onClick={() => deleteFiles(selectedFiles)} className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700"><Trash2 size={14} /> মুছুন</button>
            </>
          )}
          <button onClick={() => setSelected([])} className="ml-auto px-2 py-1.5 text-white/70 hover:text-white">বাতিল</button>
        </div>
      )}

      {loading ? (
        <div className="py-16 flex justify-center text-gray-400"><Loader2 className="animate-spin" /></div>
      ) : (
        <>
          {/* ফোল্ডার */}
          {folders.length > 0 && !q && (
            <div className="mb-6">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">ফোল্ডার</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
                {folders.map((f) => (
                  <div key={f.path} className="group relative">
                    <button
                      onClick={() => setPath(f.path)}
                      className="w-full flex items-center gap-3 px-4 py-3 rounded-xl border border-gray-200 bg-white hover:border-[#c9a84c] hover:bg-amber-50/40 text-left transition"
                    >
                      <Folder size={22} fill="#c9a84c" style={{ color: '#c9a84c' }} className="shrink-0" />
                      <span className="text-sm font-medium text-gray-800 truncate">{f.name}</span>
                    </button>
                    {mode === 'page' && (
                      <button
                        onClick={() => deleteFolder(f)}
                        title="ফোল্ডার মুছুন"
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-gray-400 hover:text-red-600 hover:bg-red-50 opacity-0 group-hover:opacity-100 focus:opacity-100 transition"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ফাইল */}
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
              ফাইল {visibleFiles.length > 0 && `(${visibleFiles.length}${cursor ? '+' : ''})`}
            </p>
            {visibleFiles.length > 0 && (
              <button
                onClick={() => setSelected(allSelected ? [] : visibleFiles.map((f) => f.public_id))}
                className="flex items-center gap-1 text-xs text-gray-500 hover:text-gray-900"
              >
                {allSelected ? <CheckSquare size={14} /> : <Square size={14} />} সব বাছাই
              </button>
            )}
          </div>

          {visibleFiles.length === 0 ? (
            <div className="py-14 rounded-xl border-2 border-dashed border-gray-200 bg-white text-center text-gray-400 text-sm">
              <Upload className="mx-auto mb-2" />
              {q ? 'কিছু পাওয়া যায়নি।' : 'এই ফোল্ডারে এখনো কিছু নেই। "আপলোড" চাপুন বা ছবি টেনে এনে এখানে ছেড়ে দিন।'}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
              {visibleFiles.map((f) => {
                const isSel = selected.includes(f.public_id)
                return (
                  <div key={f.public_id} className={`group relative rounded-xl overflow-hidden bg-white border transition ${isSel ? 'border-[#c9a84c] ring-2 ring-[#c9a84c]/50' : 'border-gray-200 hover:border-gray-300'}`}>
                    <button onClick={() => openFile(f)} className="block w-full aspect-square bg-gray-100 relative">
                      <img src={thumbUrl(f)} alt={f.name} loading="lazy" className="w-full h-full object-cover" />
                      {f.resource_type === 'video' && (
                        <span className="absolute inset-0 flex items-center justify-center">
                          <span className="w-9 h-9 rounded-full bg-black/60 flex items-center justify-center"><Play size={16} fill="white" className="text-white ml-0.5" /></span>
                        </span>
                      )}
                    </button>
                    <button
                      onClick={() => toggle(f.public_id)}
                      className={`absolute top-1.5 left-1.5 p-0.5 rounded bg-white/90 shadow-sm transition ${isSel ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'} ${selected.length ? 'opacity-100' : ''}`}
                      title="বাছাই করুন"
                    >
                      {isSel ? <CheckSquare size={16} style={{ color: '#a8893a' }} /> : <Square size={16} className="text-gray-500" />}
                    </button>
                    {mode === 'page' && (
                      <button
                        onClick={async () => { const ok = await copyText(f.url); showNotice(ok ? 'লিংক কপি হয়েছে।' : 'কপি করা যায়নি।') }}
                        title="লিংক কপি"
                        className="absolute top-1.5 right-1.5 p-1 rounded bg-white/90 shadow-sm opacity-0 group-hover:opacity-100 transition text-gray-700"
                      >
                        <Copy size={14} />
                      </button>
                    )}
                    <div className="px-2 py-1.5">
                      <p className="text-[11px] text-gray-700 truncate" title={f.name}>{f.name}</p>
                      <p className="text-[10px] text-gray-400">{formatBytes(f.bytes)}{f.width ? ` · ${f.width}×${f.height}` : ''}</p>
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {cursor && !q && (
            <div className="text-center mt-5">
              <button onClick={loadMore} disabled={loadingMore} className="px-5 py-2 rounded-lg border border-gray-200 bg-white text-sm font-medium hover:bg-gray-50 disabled:opacity-50">
                {loadingMore ? 'লোড হচ্ছে...' : 'আরও দেখুন'}
              </button>
            </div>
          )}
        </>
      )}

      {detail && (
        <FileDetail
          file={detail}
          onClose={() => setDetail(null)}
          onCopy={async (text) => { const ok = await copyText(text); showNotice(ok ? 'লিংক কপি হয়েছে।' : 'কপি করা যায়নি।') }}
          onDelete={() => deleteFiles([detail])}
        />
      )}
    </div>
  )
}

// CLD = Cloudinary। ক্রেডিট হলো Cloudinary-র মাসিক "খরচের হিসাব":
// ১ ক্রেডিট = ১ GB জায়গা, অথবা ১ GB দেখানো (bandwidth), অথবা ১০০০টা ছবি-রূপান্তর।
function UsageBar({ stats }) {
  const [open, setOpen] = useState(false)
  const pct = stats.creditsPercent ?? (stats.creditsLimit ? (stats.creditsUsed / stats.creditsLimit) * 100 : null)
  const used = stats.creditsUsed ?? 0
  return (
    <div className="mb-4 text-xs text-gray-500">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <span className="font-bold text-gray-700">CLD</span>
        <span>জায়গা: <b className="text-gray-700">{formatBytes(stats.storageBytes)}</b></span>
        {pct !== null && (
          <span className="flex items-center gap-2">
            এই মাসের খরচ: <b className="text-gray-700">{used.toFixed(2)}</b> / {stats.creditsLimit} ক্রেডিট
            <span className="w-24 h-1.5 rounded-full bg-gray-200 overflow-hidden inline-block">
              <span className={`block h-full ${pct > 80 ? 'bg-red-500' : 'bg-[#c9a84c]'}`} style={{ width: `${Math.max(2, Math.min(100, pct))}%` }} />
            </span>
            <span>{pct < 1 ? '১%-এর কম' : `${Math.round(pct)}%`}</span>
          </span>
        )}
        <button type="button" onClick={() => setOpen((v) => !v)} className="text-[#8a6f2a] underline underline-offset-2">
          {open ? 'বন্ধ করুন' : 'এর মানে কী?'}
        </button>
      </div>
      {open && (
        <div className="mt-2 p-3 rounded-lg bg-white border border-gray-200 leading-relaxed space-y-1">
          <p><b>জায়গা</b>: আপনার সব ছবি-ভিডিও মিলে Cloudinary-তে কতটা জায়গা নিয়েছে।</p>
          <p>
            <b>ক্রেডিট</b>: Free প্ল্যানে প্রতি মাসে {stats.creditsLimit ?? 25} ক্রেডিট পাওয়া যায়। তিন রকম কাজে ক্রেডিট খরচ হয়:
            ১ GB জায়গা = ১ ক্রেডিট, মানুষ সাইটে ছবি দেখলে ১ GB ডাউনলোড = ১ ক্রেডিট, আর ১০০০টা ছবি ছোট-বড় করা = ১ ক্রেডিট।
          </p>
          {(stats.bandwidthBytes != null || stats.transformations != null) && (
            <p>
              এখনকার হিসাব: জায়গা {formatBytes(stats.storageBytes)}
              {stats.bandwidthBytes != null && <> · দেখানো হয়েছে {formatBytes(stats.bandwidthBytes)}</>}
              {stats.transformations != null && <> · ছবি রূপান্তর {stats.transformations}টা</>}
            </p>
          )}
          <p>মাস শেষে ক্রেডিটের হিসাব আবার শূন্য থেকে শুরু হয়। বার লাল হলে (৮০%-এর বেশি) বুঝবেন সীমার কাছে চলে এসেছেন।</p>
        </div>
      )}
    </div>
  )
}

// একটা ফাইলে ক্লিক করলে বড় করে দেখায়, আর তার সরাসরি লিংক দেয়
function FileDetail({ file, onClose, onCopy, onDelete }) {
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  const copy = async () => {
    await onCopy(file.url)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return createPortal(
    <div className="fixed inset-0 z-[90] bg-black/70 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl w-full max-w-4xl max-h-[92vh] overflow-hidden flex flex-col md:flex-row" onClick={(e) => e.stopPropagation()}>
        <div className="md:flex-1 bg-gray-900 flex items-center justify-center min-h-[240px] max-h-[50vh] md:max-h-none">
          {file.resource_type === 'video' ? (
            <video src={file.url} controls className="max-w-full max-h-[50vh] md:max-h-[85vh]" />
          ) : (
            <img src={file.url.replace('/image/upload/', '/image/upload/c_limit,w_1600,f_auto,q_auto/')} alt={file.name} className="max-w-full max-h-[50vh] md:max-h-[85vh] object-contain" />
          )}
        </div>
        <div className="md:w-80 p-5 flex flex-col gap-4 overflow-y-auto">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="font-bold text-gray-900 break-words flex items-center gap-1.5">
                {file.resource_type === 'video' ? <Film size={15} /> : <ImageIcon size={15} />} {file.name}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                {formatBytes(file.bytes)}{file.width ? ` · ${file.width}×${file.height}` : ''}{file.duration ? ` · ${Math.round(file.duration)} সেকেন্ড` : ''}
              </p>
              {file.created_at && <p className="text-xs text-gray-400">{new Date(file.created_at).toLocaleString('bn-BD')}</p>}
            </div>
            <button onClick={onClose} className="p-1 rounded hover:bg-gray-100"><X size={18} /></button>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">সরাসরি লিংক (raw link)</label>
            <textarea readOnly value={file.url} onFocus={(e) => e.target.select()} rows={3} className="w-full px-2.5 py-2 rounded-lg border border-gray-200 text-xs font-mono bg-gray-50 resize-none" />
            <button onClick={copy} className="mt-2 w-full flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold" style={{ backgroundColor: '#c9a84c', color: '#1a1a1a' }}>
              {copied ? <><Check size={16} /> কপি হয়েছে</> : <><Copy size={16} /> লিংক কপি করুন</>}
            </button>
          </div>

          <a href={file.url} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 py-2 rounded-lg border border-gray-200 text-sm text-gray-700 hover:bg-gray-50">
            <ExternalLink size={14} /> নতুন ট্যাবে খুলুন
          </a>

          <button onClick={onDelete} className="mt-auto flex items-center justify-center gap-2 py-2 rounded-lg bg-red-50 text-red-600 text-sm font-semibold hover:bg-red-100">
            <Trash2 size={14} /> Cloudinary থেকে মুছুন
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}

export default MediaLibrary
