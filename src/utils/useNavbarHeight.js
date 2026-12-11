import { useEffect, useState } from 'react'

// উপরের Navbar কত উঁচু, সেটা মাপে। স্ক্রিনের মাপ বদলালে আবার মাপে।
// রুম-বার বা ফিল্টার-বার যেন Navbar-এর ঠিক নিচে আটকে থাকে, তার জন্য লাগে।
export default function useNavbarHeight(fallback = 64) {
  const [height, setHeight] = useState(fallback)

  useEffect(() => {
    const nav = document.querySelector('nav.sticky, header.sticky, .sticky.top-0')
    if (!nav) return
    const update = () => setHeight(Math.round(nav.getBoundingClientRect().height))
    update()
    const observer = new ResizeObserver(update)
    observer.observe(nav)
    return () => observer.disconnect()
  }, [])

  return height
}
