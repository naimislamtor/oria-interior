import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import MediaLibrary from './MediaLibrary'

// প্রজেক্ট এডিটর থেকে মিডিয়া লাইব্রেরি খুলে ছবি/ভিডিও বাছাই করার জানালা
function MediaPickerModal({ title, accept = 'image', onPick, onClose }) {
  useEffect(() => {
    const old = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = old }
  }, [])

  return createPortal(
    <div className="fixed inset-0 z-[80] bg-black/60 flex items-center justify-center p-2 md:p-6" onClick={onClose}>
      <div className="bg-[#f4f4f5] rounded-2xl w-full max-w-6xl h-[92vh] flex flex-col overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-3 bg-white border-b border-gray-200">
          <div>
            <h2 className="font-bold text-gray-900">{title}</h2>
            <p className="text-xs text-gray-500">ছবিতে ক্লিক করে বাছাই করুন, তারপর উপরের "যোগ করুন" চাপুন। চাইলে এখান থেকেই নতুন ছবি আপলোড করতে পারেন।</p>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-gray-100"><X size={20} /></button>
        </div>
        <div className="flex-1 overflow-y-auto p-4 md:p-5">
          <MediaLibrary mode="picker" accept={accept} onPick={(files) => { onPick(files); onClose() }} />
        </div>
      </div>
    </div>,
    document.body,
  )
}

export default MediaPickerModal
