import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

const SITE_NAME = 'Spurs Account'
const DEFAULT_DESCRIPTION = 'Sign in once and move between Spurs apps securely.'
const ORIGIN = import.meta.env.VITE_SITE_URL?.replace(/\/$/, '')

type SeoProps = {
  title: string
  description?: string
  noindex?: boolean
  image?: string
}

function setMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

function setCanonical(href: string) {
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (!el) {
    el = document.createElement('link')
    el.rel = 'canonical'
    document.head.appendChild(el)
  }
  el.href = href
}

const Seo = ({
  title,
  description = DEFAULT_DESCRIPTION,
  noindex = false,
  image,
}: SeoProps) => {
  const { pathname } = useLocation()

  useEffect(() => {
    const fullTitle = `${title} | ${SITE_NAME}`
    const url = `${ORIGIN ?? window.location.origin}${pathname}`

    document.title = fullTitle
    setMeta('name', 'description', description)
    setMeta('name', 'robots', noindex ? 'noindex, nofollow' : 'index, follow')
    setCanonical(url)

    setMeta('property', 'og:title', fullTitle)
    setMeta('property', 'og:description', description)
    setMeta('property', 'og:url', url)
    setMeta('name', 'twitter:title', fullTitle)
    setMeta('name', 'twitter:description', description)
    if (image) {
      setMeta('property', 'og:image', image)
      setMeta('name', 'twitter:image', image)
    }
  }, [title, description, noindex, image, pathname])

  return null
}

export default Seo
