import { useState } from 'react'
import { FolderOpen } from 'lucide-react'
import MediaPickerModal from './MediaPickerModal'

// লিংকের ঘরের পাশে বসানোর বাটন: চাপলে মিডিয়া লাইব্রেরি খোলে,
// একটা ছবি বাছাই করলে তার লিংক onPick(url)-এ পাঠায়।
function LibraryPickButton({ onPick, accept = 'image', title = 'মিডিয়া লাইব্রেরি থেকে ছবি বাছাই করুন', label = 'লাইব্রেরি', className = '' }) {
  const [open, setOpen] = useState(false)

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        title="মিডিয়া লাইব্রেরি থেকে বাছাই করুন"
        className={`flex items-center justify-center gap-1.5 px-3 rounded-lg text-xs font-semibold border border-[#c9a84c] text-[#8a6f2a] bg-amber-50 hover:bg-amber-100 shrink-0 ${className}`}
      >
        <FolderOpen size={14} /> {label}
      </button>
      {open && (
        <MediaPickerModal
          title={title}
          accept={accept}
          onPick={(files) => files[0] && onPick(files[0].url)}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  )
}

export default LibraryPickButton
