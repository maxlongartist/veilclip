export const LIMIT = 100000
// Rules return spans in the original text. Never rescan replacement strings.
const rules = [
  ['Private key', /-----BEGIN (?:[A-Z0-9 ]{1,40} )?PRIVATE KEY-----[\s\S]*?(?:-----END (?:[A-Z0-9 ]{1,40} )?PRIVATE KEY-----|$)/g],
  ['Credential', /\b(?:gh[pousr]_|github_pat_|sk-(?:proj-|ant-)?|xox[baprs]-|AIza|AKIA|ASIA|npm_|sk_live_|rk_live_)[a-zA-Z0-9_-]{14,}/g],
  ['Credential', /\beyJ[\w-]{6,}\.[\w-]+\.[\w-]*/g],
  ['Credential', /\b(?:Bearer|Basic)[ \t]+([A-Za-z0-9._~+/=-]+)/gi],
  ['Credential', /\b(?:[\w-]{0,48}[_-])?(?:api[_-]?key|access[_-]?key|password|passwd|pwd|token|secret|private[_-]?key|authorization|cookie|set-cookie|signature)["']?[ \t]*[:=][ \t]*([^\r\n]+)/gi],
  ['Credential', /\b[a-z][a-z0-9+.-]{1,20}:\/\/([^\s/@?#]{1,256}@)/gi],
  ['Home folder', /(?:\/(?:Users|home)\/|[A-Za-z]:\\Users\\)([^/\\\r\n]{1,120})/gi],
  ['Email', /[\w.%+-]{1,96}@[\w.-]{1,160}\.[a-z]{2,24}\b/gi],
  ['IP address', /\b(?:\d{1,3}\.){3}\d{1,3}\b/g],
  ['Wallet', /\b0x[a-f0-9]{40}\b/gi],
  ['Private key', /\b(?:0x)?[a-f0-9]{64}\b/gi],
  ['Phone', /(?:\+?1[ .-]?)?\(?\d{3}\)?[ .-]\d{3}[ .-]\d{4}\b/g]
]

export function scan(text, extras = '') {
  if (!text.trim() || text.length > LIMIT) throw new Error('Paste between 1 and 100,000 characters.')
  const hits = []
  for (const [label, pattern] of rules) {
    for (const match of text.matchAll(pattern)) {
      const value = match[1] ?? match[0]
      const end = match.index + match[0].length
      hits.push({start:end-value.length, end, label})
    }
  }
  const terms = extras.split(',').map(t => t.trim()).filter(Boolean)
  if (extras.length > 200 || terms.length > 8) throw new Error('Use up to 8 terms and 200 characters.')
  for (const term of new Set(terms)) {
    const escaped = Array.from(term, c => String.fromCodePoint(92)+'u{'+c.codePointAt(0).toString(16)+'}').join('')
    for (const match of text.matchAll(new RegExp(escaped,'giu'))) {
      hits.push({start:match.index,end:match.index+match[0].length,label:'Custom'})
    }
  }
  hits.sort((a,b) => a.start-b.start || b.end-a.end)
  const merged = []
  for (const hit of hits) {
    const last = merged.at(-1)
    if (last && last.end > hit.start) last.end = Math.max(last.end,hit.end)
    else merged.push(hit)
  }
  if (merged.length > 2000) throw new Error('Too many matches. Review a smaller section.')
  const parts = [], counts = new Map(), aliases = new Map()
  let offset = 0
  for (const {start,end,label} of merged) {
    const value = text.slice(start,end)
    counts.set(label,(counts.get(label) || 0)+1)
    if (!aliases.has(value)) aliases.set(value, '['+label.toUpperCase()+' '+(aliases.size+1)+']')
    parts.push({text:text.slice(offset,start)}, {text:aliases.get(value), masked:true})
    offset = end
  }
  parts.push({text:text.slice(offset)})
  return {parts,counts,total:merged.length,output:parts.map(p=>p.text).join('')}
}
