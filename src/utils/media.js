// ছবি আর ভিডিওর লিংক নিয়ে কাজ করার ছোট ছোট সাহায্যকারী ফাংশন

export const isHttpUrl = (value) => typeof value === 'string' && /^https?:\/\/\S+$/i.test(value.trim())

// Cloudinary লিংক হলে ছোট আর হালকা ভার্সন বানায় (যেমন গ্রিডের জন্য ৬০০px)।
// অন্য জায়গার লিংক হলে যেমন আছে তেমনই ফেরত দেয়।
export function optimizedImage(url, width) {
  if (!url || !url.includes('res.cloudinary.com') || !url.includes('/image/upload/')) return url
  const transform = width ? `f_auto,q_auto,w_${width},c_limit` : 'f_auto,q_auto'
  return url.replace('/image/upload/', `/image/upload/${transform}/`)
}

// ভিডিও লিংক দেখে ঠিক করে কোন প্লেয়ারে চলবে
export function parseVideo(url) {
  if (!url) return null
  const u = url.trim()

  const yt = u.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/i)
  if (yt) {
    return {
      type: 'embed',
      src: `https://www.youtube-nocookie.com/embed/${yt[1]}?rel=0`,
      thumbnail: `https://img.youtube.com/vi/${yt[1]}/hqdefault.jpg`,
    }
  }

  const vimeo = u.match(/vimeo\.com\/(?:video\/)?(\d+)/i)
  if (vimeo) return { type: 'embed', src: `https://player.vimeo.com/video/${vimeo[1]}`, thumbnail: null }

  if (/\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(u) || u.includes('/video/upload/')) {
    const thumbnail = u.includes('res.cloudinary.com')
      ? u.replace('/video/upload/', '/video/upload/so_1,f_jpg,w_600/').replace(/\.(mp4|webm|mov|m4v)(\?.*)?$/i, '.jpg')
      : null
    return { type: 'file', src: u, thumbnail }
  }

  return null
}

// যে লিংকগুলো সাধারণত সরাসরি ছবি হিসেবে কাজ করে না, সেগুলোর জন্য সতর্কবার্তা
export function linkWarning(url) {
  if (!url) return ''
  if (!isHttpUrl(url)) return 'লিংক https:// দিয়ে শুরু হতে হবে'
  if (/drive\.google\.com|docs\.google\.com/i.test(url)) return 'Google Drive-এর লিংক প্রায়ই কাজ করে না'
  if (/photos\.google|photos\.app\.goo\.gl/i.test(url)) return 'Google Photos-এর লিংক কাজ করে না'
  if (/fbcdn\.net|facebook\.com|fbsbx\.com/i.test(url)) return 'Facebook-এর লিংক কিছুদিন পর মেয়াদ শেষ হয়ে যায়'
  if (/dropbox\.com/i.test(url) && !/raw=1|dl\.dropboxusercontent/i.test(url)) return 'Dropbox লিংকের শেষে ?raw=1 দিতে হবে'
  return ''
}

// একটা বক্সে পেস্ট করা অনেকগুলো লিংক আলাদা করে (লাইন, স্পেস বা কমা দিয়ে আলাদা)
export function splitLinks(text) {
  return (text || '')
    .split(/[\s,]+/)
    .map((s) => s.trim())
    .filter(Boolean)
}

// মিডিয়া লাইব্রেরির ফাইলের ছোট চারকোনা প্রিভিউ (ভিডিও হলে তার একটা ফ্রেম)
export function thumbUrl(file, size = 300) {
  if (!file?.url) return ''
  const t = `c_fill,w_${size},h_${size},f_auto,q_auto`
  if (file.resource_type === 'video') {
    return file.url.replace('/video/upload/', `/video/upload/so_1,${t}/`).replace(/\.[a-z0-9]+$/i, '.jpg')
  }
  return file.url.replace('/image/upload/', `/image/upload/${t}/`)
}

export function formatBytes(bytes) {
  if (!bytes && bytes !== 0) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`
  return `${(bytes / 1024 / 1024 / 1024).toFixed(2)} GB`
}

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.style.position = 'fixed'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.select()
    const ok = document.execCommand('copy')
    ta.remove()
    return ok
  }
}
