import axios from 'axios'
import { StorageService } from './storageService'

// CORS proxy for RSS feeds with fallbacks
const CORS_PROXIES = [
  'https://api.allorigins.win/get?url=',
  'https://corsproxy.io/?',
  'https://cors-anywhere.herokuapp.com/',
  'https://api.allorigins.win/raw?url='
]

export class NewsService {
  constructor() {
    this.sources = this.loadSources()
  }

  loadSources() {
    const stored = StorageService.getSources()
    if (stored) {
      return stored
    }
    
    // Default sources - using more reliable RSS feeds
    return [
      {
        id: 'bbc-world',
        name: 'BBC World News',
        url: 'https://feeds.bbci.co.uk/news/world/rss.xml',
        type: 'rss',
        enabled: true
      },
      {
        id: 'guardian-world',
        name: 'The Guardian World News',
        url: 'https://www.theguardian.com/world/rss',
        type: 'rss',
        enabled: true
      },
      {
        id: 'guardian-us',
        name: 'The Guardian US News',
        url: 'https://www.theguardian.com/us-news/rss',
        type: 'rss',
        enabled: true
      },
      {
        id: 'npr-news',
        name: 'NPR News',
        url: 'https://feeds.npr.org/1001/rss.xml',
        type: 'rss',
        enabled: true
      },
      {
        id: 'hackernews',
        name: 'Hacker News',
        url: 'https://hnrss.org/frontpage',
        type: 'rss',
        enabled: true
      },
      {
        id: 'reuters-world',
        name: 'Reuters World News',
        url: 'https://feeds.reuters.com/reuters/worldNews',
        type: 'rss',
        enabled: true
      },
      {
        id: 'thehindu-news',
        name: 'The Hindu News',
        url: 'https://www.thehindu.com/feeder/default.rss',
        type: 'rss',
        enabled: true
      },
      {
        id: 'toi-topstories',
        name: 'Times of India Top Stories',
        url: 'https://timesofindia.indiatimes.com/rssfeedstopstories.cms',
        type: 'rss',
        enabled: true
      },
      {
        id: 'ndtv-india',
        name: 'NDTV India News',
        url: 'https://feeds.feedburner.com/ndtvnews-india-news',
        type: 'rss',
        enabled: true
      }
    ]
  }

  saveSources(sources) {
    StorageService.saveSources(sources)
    this.sources = sources
  }

  getSources() {
    return this.sources
  }

  async fetchFromRSS(url) {
    console.log(`Fetching RSS/Atom from: ${url}`)
    
    // Try multiple CORS proxies
    for (let i = 0; i < CORS_PROXIES.length; i++) {
      const proxy = CORS_PROXIES[i]
      try {
        console.log(`Trying proxy ${i + 1}/${CORS_PROXIES.length}: ${proxy}`)
        
        const proxyUrl = proxy + encodeURIComponent(url)
        const response = await axios.get(proxyUrl, {
          timeout: 15000,
          headers: {
            'Accept': 'application/atom+xml, application/rss+xml, application/xml, text/xml, */*'
          }
        })
        
        // Handle different proxy response formats
        let xmlText = response.data
        if (typeof response.data === 'object' && response.data.contents) {
          xmlText = response.data.contents
        } else if (typeof response.data === 'object' && response.data.data) {
          xmlText = response.data.data
        }
        
        if (!xmlText || typeof xmlText !== 'string') {
          throw new Error('Invalid response format')
        }

        // Some proxies wrap XML in JSON-looking strings or HTML error pages
        xmlText = xmlText.trim()
        if (!xmlText.includes('<')) {
          throw new Error('Response is not XML')
        }
        
        const articles = this.parseFeedXml(xmlText)
        console.log(`Successfully fetched ${articles.length} articles from ${url}`)
        return articles
        
      } catch (error) {
        console.warn(`Proxy ${i + 1} failed for ${url}:`, error.message)
        
        // If this is the last proxy, log the error and return empty array
        if (i === CORS_PROXIES.length - 1) {
          console.error(`All proxies failed for ${url}. Final error:`, error.message)
          return []
        }
        
        // Continue to next proxy
        continue
      }
    }
    
    return []
  }

  /**
   * Parse RSS 2.0 or Atom 1.0 (incl. Google Alerts) XML into articles.
   * Uses getElementsByTagName so default XML namespaces still resolve —
   * querySelector often misses Atom elements under xmlns="http://www.w3.org/2005/Atom".
   */
  parseFeedXml(xmlText) {
    const parser = new DOMParser()
    const xmlDoc = parser.parseFromString(xmlText, 'text/xml')

    const parseError = xmlDoc.getElementsByTagName('parsererror')[0]
    if (parseError) {
      throw new Error('Failed to parse feed XML: ' + (parseError.textContent || '').slice(0, 200))
    }

    const rssItems = Array.from(xmlDoc.getElementsByTagName('item'))
    const atomEntries = Array.from(xmlDoc.getElementsByTagName('entry'))
    const isAtom = atomEntries.length > 0 || xmlDoc.getElementsByTagName('feed').length > 0

    const items = rssItems.length > 0 ? rssItems : atomEntries
    const channelTitle = this.cleanText(
      this.firstChildText(xmlDoc.getElementsByTagName('channel')[0], 'title') ||
      this.firstChildText(xmlDoc.getElementsByTagName('feed')[0], 'title') ||
      ''
    )

    // Valid empty Atom/RSS feed (common for quiet Google Alerts)
    if (items.length === 0) {
      if (isAtom || xmlDoc.getElementsByTagName('rss').length > 0 || xmlDoc.getElementsByTagName('channel').length > 0) {
        return []
      }
      throw new Error('No feed items found in XML')
    }

    return items.map((item) => {
      const rawTitle = this.firstChildText(item, 'title') || ''
      const title = this.cleanText(rawTitle)
      const link = this.extractItemLink(item)
      const description =
        this.firstChildText(item, 'description') ||
        this.firstChildText(item, 'summary') ||
        this.firstChildText(item, 'content') ||
        ''
      const pubDate =
        this.firstChildText(item, 'pubDate') ||
        this.firstChildText(item, 'published') ||
        this.firstChildText(item, 'updated') ||
        ''
      const guid =
        this.firstChildText(item, 'guid') ||
        this.firstChildText(item, 'id') ||
        ''

      const imageUrl = this.extractImageUrl(item, description)

      return {
        id: (guid || link || title || String(Date.now() + Math.random())).trim(),
        title: title.trim(),
        link: link.trim(),
        description: this.extractDescription({ description, content: description }),
        pubDate: pubDate ? new Date(pubDate) : new Date(),
        source: channelTitle || 'Unknown Source',
        category: null,
        location: null,
        content: description,
        imageUrl
      }
    }).filter((article) => article.title && article.link)
  }

  /** Direct-child text only — avoids picking nested titles from media/group nodes. */
  firstChildText(parent, localName) {
    if (!parent) return ''
    const children = parent.childNodes
    for (let i = 0; i < children.length; i++) {
      const node = children[i]
      if (node.nodeType === 1 && node.localName === localName) {
        return node.textContent || ''
      }
    }
    return ''
  }

  extractItemLink(item) {
    const links = Array.from(item.getElementsByTagName('link'))

    // Atom: <link href="..." rel="alternate" /> — prefer alternate, else first with href
    const withHref = links.filter((el) => el.getAttribute('href'))
    const alternate = withHref.find((el) => {
      const rel = (el.getAttribute('rel') || 'alternate').toLowerCase()
      return rel === 'alternate' || rel.includes('alternate')
    })
    const atomHref = (alternate || withHref[0])?.getAttribute('href') || ''

    // RSS: <link>url</link>
    const rssLink = this.firstChildText(item, 'link')

    const raw = (rssLink || atomHref || '').trim()
    return this.unwrapGoogleRedirect(raw)
  }

  /** Google Alerts wrap destinations in https://www.google.com/url?...&url=DEST */
  unwrapGoogleRedirect(url) {
    if (!url) return ''

    // Some XML parsers leave &amp; intact in attribute values
    const normalized = url.replace(/&amp;/gi, '&').trim()

    try {
      const parsed = new URL(normalized)
      if (
        parsed.hostname.includes('google.') &&
        (parsed.pathname === '/url' || parsed.pathname.endsWith('/url'))
      ) {
        const dest = parsed.searchParams.get('url') || parsed.searchParams.get('q')
        if (dest) return dest
      }
    } catch {
      // Fall through to regex extraction
    }

    const match = normalized.match(/[?&]url=([^&]+)/i)
    if (match) {
      try {
        return decodeURIComponent(match[1])
      } catch {
        return match[1]
      }
    }

    return normalized
  }

  cleanText(value) {
    if (!value) return ''
    // Decode entities then strip tags (Google Alert titles are type="html" with <b>)
    const textarea = document.createElement('textarea')
    textarea.innerHTML = value
    const decoded = textarea.value
    return decoded
      .replace(/<[^>]*>/g, ' ')
      .replace(/&nbsp;/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim()
  }

  extractDescription(item) {
    const content = item.description || item.content || item.summary || ''
    if (!content) return ''
    
    const text = this.cleanText(content)
    return text.length > 150 ? text.substring(0, 150) + '...' : text
  }

  extractImageUrl(item, description) {
    let imageUrl = null

    // 1. Media / thumbnail-style nodes (localName match works across namespaces)
    const candidates = [
      ...Array.from(item.getElementsByTagName('content')),
      ...Array.from(item.getElementsByTagName('thumbnail')),
      ...Array.from(item.getElementsByTagName('media:thumbnail')),
      ...Array.from(item.getElementsByTagNameNS('http://search.yahoo.com/mrss/', 'content')),
      ...Array.from(item.getElementsByTagNameNS('http://search.yahoo.com/mrss/', 'thumbnail'))
    ]

    for (const node of candidates) {
      const medium = (node.getAttribute('medium') || '').toLowerCase()
      const type = (node.getAttribute('type') || '').toLowerCase()
      const url = node.getAttribute('url')
      if (!url) continue
      if (medium === 'image' || type.startsWith('image/') || node.localName === 'thumbnail') {
        imageUrl = url
        break
      }
    }

    // 2. Enclosure with image type
    if (!imageUrl) {
      const enclosures = Array.from(item.getElementsByTagName('enclosure'))
      for (const enclosure of enclosures) {
        const type = enclosure.getAttribute('type') || ''
        if (type.startsWith('image/')) {
          imageUrl = enclosure.getAttribute('url')
          break
        }
      }
    }

    // 3. Extract from description/content HTML
    if (!imageUrl && description) {
      const imgMatch = description.match(/<img[^>]+src=["']([^"']+)["']/i)
      if (imgMatch) {
        imageUrl = imgMatch[1]
      }
    }

    // 4. Look for image element
    if (!imageUrl) {
      const image = item.getElementsByTagName('image')[0]
      if (image) {
        imageUrl =
          this.firstChildText(image, 'url') ||
          image.textContent ||
          image.getAttribute('href')
      }
    }

    if (imageUrl) {
      imageUrl = imageUrl.trim()
      if (imageUrl.startsWith('http') || imageUrl.startsWith('//')) {
        if (imageUrl.startsWith('//')) {
          imageUrl = 'https:' + imageUrl
        }
        return imageUrl
      }
    }

    return null
  }

  async fetchFromJSON(url) {
    console.log(`Fetching JSON from: ${url}`)
    
    try {
      const response = await axios.get(url, {
        timeout: 15000, // 15 second timeout
        headers: {
          'Accept': 'application/json',
          'User-Agent': 'Top20-News-Aggregator/1.0'
        }
      })
      
      const data = response.data
      
      if (!data || typeof data !== 'object') {
        throw new Error('Invalid JSON response format')
      }
      
      // Adapt JSON structure to our format
      const articles = data.articles?.map(article => ({
        id: article.id || article.url || article.title || Date.now() + Math.random(),
        title: article.title || '',
        link: article.url || article.link || '',
        description: article.description || article.summary || '',
        pubDate: new Date(article.publishedAt || article.date || article.pubDate),
        source: article.source?.name || article.source || 'Unknown Source',
        category: null,
        location: null,
        content: article.content || article.description || '',
        imageUrl: article.urlToImage || article.image || article.thumbnail || null
      })).filter(article => article.title && article.link) || []
      
      console.log(`Successfully fetched ${articles.length} articles from JSON API`)
      return articles
      
    } catch (error) {
      console.error(`Error fetching JSON from ${url}:`, error.message)
      return []
    }
  }

  async aggregateNews() {
    const enabledSources = this.sources.filter(source => source.enabled)
    console.log(`Aggregating news from ${enabledSources.length} sources`)
    
    if (enabledSources.length === 0) {
      console.warn('No enabled sources found')
      return []
    }

    const allPromises = enabledSources.map(async (source) => {
      try {
        console.log(`Fetching from ${source.name} (${source.type})`)
        
        if (source.type === 'rss') {
          const articles = await this.fetchFromRSS(source.url)
          return { source: source.name, articles, success: true }
        } else if (source.type === 'json') {
          const articles = await this.fetchFromJSON(source.url)
          return { source: source.name, articles, success: true }
        }
        
        return { source: source.name, articles: [], success: false, error: 'Unsupported source type' }
      } catch (error) {
        console.error(`Error fetching from ${source.name}:`, error)
        return { source: source.name, articles: [], success: false, error: error.message }
      }
    })

    try {
      const results = await Promise.allSettled(allPromises)
      const allArticles = []
      let successCount = 0
      let totalAttempts = 0

      results.forEach((result, index) => {
        const sourceName = enabledSources[index].name
        totalAttempts++
        
        if (result.status === 'fulfilled') {
          const { articles, success, error } = result.value
          
          if (success && articles.length > 0) {
            allArticles.push(...articles)
            successCount++
            console.log(`✓ ${sourceName}: ${articles.length} articles`)
          } else {
            console.warn(`✗ ${sourceName}: ${error || 'No articles found'}`)
          }
        } else {
          console.error(`✗ ${sourceName}: Promise rejected -`, result.reason)
        }
      })

      console.log(`Aggregation complete: ${successCount}/${totalAttempts} sources succeeded`)
      console.log(`Total articles before filtering: ${allArticles.length}`)

      // Remove duplicates based on title similarity
      const uniqueArticles = this.removeDuplicates(allArticles)
      
      // Sort by publication date and limit to top 20
      const sortedArticles = uniqueArticles
        .sort((a, b) => b.pubDate - a.pubDate)
        .slice(0, 20)

      console.log(`Final article count: ${sortedArticles.length}`)
      return sortedArticles
      
    } catch (error) {
      console.error('Error in aggregateNews:', error)
      return []
    }
  }

  // Helper method to remove duplicate articles
  removeDuplicates(articles) {
    const seen = new Set()
    const unique = []
    
    for (const article of articles) {
      // Create a simple hash based on title (first 50 chars, lowercased)
      const hash = article.title.toLowerCase().substring(0, 50)
      
      if (!seen.has(hash)) {
        seen.add(hash)
        unique.push(article)
      }
    }
    
    return unique
  }
} 