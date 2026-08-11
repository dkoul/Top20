import { parseHTML } from 'linkedom'

const { window, document } = parseHTML('<!doctype html><html><body></body></html>')
Object.defineProperty(window, 'location', {
  value: {
    href: 'http://localhost/',
    protocol: 'http:',
    host: 'localhost',
    hostname: 'localhost',
    pathname: '/',
    search: '',
    hash: ''
  },
  writable: true
})
globalThis.window = window
globalThis.document = document
globalThis.DOMParser = window.DOMParser

try {
  Object.defineProperty(globalThis, 'navigator', {
    value: { userAgent: 'node-test' },
    configurable: true
  })
} catch {
  // ignore
}

globalThis.localStorage = {
  store: {},
  getItem(k) { return this.store[k] ?? null },
  setItem(k, v) { this.store[k] = String(v) },
  removeItem(k) { delete this.store[k] }
}

const { NewsService } = await import('../src/services/newsService.js')
const service = new NewsService()

const emptyAlert = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom" xmlns:idx="urn:atom-extension:indexing">
  <id>tag:google.com,2005:reader/user/03999454738385573777/state/com.google/alerts/13545049219704690299</id>
  <title>Google Alert - Hadapsar</title>
  <link href="https://www.google.com/alerts/feeds/03999454738385573777/13545049219704690299" rel="self"/>
</feed>`

const withEntries = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom" xmlns:idx="urn:atom-extension:indexing">
  <id>tag:google.com,2005:reader/user/1/state/com.google/alerts/1</id>
  <title>Google Alert - Hadapsar</title>
  <link href="https://www.google.com/alerts/feeds/1/1" rel="self"/>
  <updated>2018-11-09T18:00:00Z</updated>
  <entry>
    <id>tag:google.com,2013:googlealerts/feed:1</id>
    <title type="html">&lt;b&gt;Hadapsar&lt;/b&gt; metro work accelerates</title>
    <link href="https://www.google.com/url?rct=j&amp;sa=t&amp;url=https%3A%2F%2Fexample.com%2Fhadapsar-metro&amp;ct=ga&amp;cd=x&amp;usg=AFQ"/>
    <published>2018-11-09T18:00:00Z</published>
    <updated>2018-11-09T18:00:00Z</updated>
    <content type="html">Construction in &lt;b&gt;Hadapsar&lt;/b&gt; continues this week.&nbsp;More details.</content>
    <author><name></name></author>
  </entry>
</feed>`

const rss = `<?xml version="1.0"?>
<rss version="2.0"><channel>
<title>BBC</title>
<item>
  <title>Hello World</title>
  <link>https://example.com/hello</link>
  <description>A story</description>
  <pubDate>Mon, 01 Jan 2024 00:00:00 GMT</pubDate>
  <guid>g1</guid>
</item>
</channel></rss>`

const empty = service.parseFeedXml(emptyAlert)
const parsed = service.parseFeedXml(withEntries)
const rssParsed = service.parseFeedXml(rss)

console.log('empty count', empty.length)
console.log('atom title:', parsed[0]?.title)
console.log('atom link:', parsed[0]?.link)
console.log('atom source:', parsed[0]?.source)
console.log('atom description:', parsed[0]?.description)
console.log('rss title:', rssParsed[0]?.title)
console.log('rss link:', rssParsed[0]?.link)

const ok =
  empty.length === 0 &&
  parsed.length === 1 &&
  parsed[0].title === 'Hadapsar metro work accelerates' &&
  parsed[0].link === 'https://example.com/hadapsar-metro' &&
  parsed[0].source === 'Google Alert - Hadapsar' &&
  parsed[0].description.includes('Hadapsar') &&
  rssParsed[0].title === 'Hello World' &&
  rssParsed[0].link === 'https://example.com/hello'

console.log(ok ? 'PASS' : 'FAIL')
if (!ok) process.exit(1)
