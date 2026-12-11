import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { X, ChevronLeft, ChevronRight } from 'lucide-react'
import { optimizedImage } from '../utils/media'

// ছবিতে ক্লিক করলে পুরো স্ক্রিনে বড় করে দেখায়।
// কিবোর্ডের তীর, মোবাইলে সোয়াইপ, আর Esc দিয়ে বন্ধ করা যায়।
function Lightbox({ images, index, onClose, onChange }) {
  const touchStartX = useRef(null)
  const current = images[index]

  const prev = () => onChange((index - 1 + images.length) % images.length)
  const next = () => onChange((index + 1) % images.length)

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowLeft') prev()
      if (e.key === 'ArrowRight') next()
    }
    document.addEventListener('keydown', onKey)
    const oldOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = oldOverflow
    }
  })

  // পরের ছবিটা আগে থেকে লোড করে রাখে, যাতে দ্রুত দেখায়
  useEffect(() => {
    if (images.length < 2) return
    const img = new Image()
    img.src = optimizedImage(images[(index + 1) % images.length].url, 1920)
  }, [index, images])

  if (!current) return null

  return createPortal(
    <div
      className="fixed inset-0 z-[100] bg-black/95 flex flex-col select-none"
      onClick={onClose}
      onTouchStart={(e) => { touchStartX.current = e.touches[0].clientX }}
      onTouchEnd={(e) => {
        if (touchStartX.current === null) return
        const dx = e.changedTouches[0].clientX - touchStartX.current
        if (Math.abs(dx) > 50) (dx > 0 ? prev : next)()
        touchStartX.current = null
      }}
    >
      <div className="flex items-center justify-between px-4 py-3 text-white/80 text-sm">
        <span>{index + 1} / {images.length}</span>
        <button onClick={onClose} className="p-2 rounded-full hover:bg-white/10" aria-label="Close">
          <X size={24} />
        </button>
      </div>

      <div className="flex-1 relative flex items-center justify-center px-2 md:px-16 min-h-0">
        <img
          key={current.url}
          src={optimizedImage(current.url, 1920)}
          alt={current.caption || ''}
          className="max-h-full max-w-full object-contain"
          onClick={(e) => e.stopPropagation()}
        />
        {images.length > 1 && (
          <>
            <button
              onClick={(e) => { e.stopPropagation(); prev() }}
              className="hidden md:flex absolute left-3 top-1/2 -translate-y-1/2 w-12 h-12 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-white"
              aria-label="Previous"
            >
              <ChevronLeft size={28} />
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); next() }}
              className="hidden md:flex absolute right-3 top-1/2 -translate-y-1/2 w-12 h-12 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-white"
              aria-label="Next"
            >
              <ChevronRight size={28} />
            </button>
          </>
        )}
      </div>

      <div className="px-4 py-4 text-center text-white/90 text-sm min-h-[3.5rem]" onClick={(e) => e.stopPropagation()}>
        {current.roomName && <span className="font-semibold" style={{ color: 'var(--accent)' }}>{current.roomName}</span>}
        {current.roomName && current.caption && <span className="opacity-50"> · </span>}
        {current.caption}
      </div>
    </div>,
    document.body,
  )
}

export default Lightbox
