import {scan,LIMIT} from './scan.js'
const el = id => document.getElementById(id)
const source = el('source'), preview = el('preview'), action = el('action')
const format = n => n.toLocaleString('en-US')
const demo = ['POST /support 401 Unauthorized','Contact: demo@example.invalid','Path: /home/example/app.log','Client: 192.0.2.8','Authorization: Bearer demo-only'].join('\n')
el('terms').oninput = () => {
  el('example').hidden = !!(source.value || el('terms').value)
  el('clear').hidden = !el('example').hidden
}
source.oninput = () => {
  const size = source.value.length
  el('count').textContent = format(size)+' characters'
  action.disabled = !source.value.trim() || size > LIMIT
  el('terms').oninput()
  el('notice').textContent = size > LIMIT ? 'Too long. Split into chunks under 100,000 characters.' : 'Only text entered here is checked. No page access.'
}
el('clear').onclick = () => {source.value=''; el('terms').value=''; location.reload()}
el('example').onclick = () => {source.value=demo; el('terms').value=''; source.oninput(); review()}
function review() {
  let result
  try { result = scan(source.value, el('terms').value) }
  catch (error) {
    el('notice').textContent = error.message
    return
  }
  el('custom').hidden = true
  el('terms').value = ''
  source.value = ''
  source.hidden = true
  preview.hidden = false
  for (const part of result.parts) {
    const node = document.createElement(part.masked ? 'mark' : 'span')
    node.textContent = part.text
    preview.append(node)
  }
  el('title').textContent = result.total ? format(result.total)+' redaction'+(result.total===1?'':'s') : 'No patterns matched'
  el('guide').textContent = 'Check the entire preview. Names, unusual keys and other sensitive details can slip through.'
  el('label').textContent = 'Copy preview'
  el('details').textContent = result.total ? [...result.counts].map(([k,v])=>k+' × '+v).join('  ·  ') : 'The original text is unchanged. Review it carefully.'
  el('count').textContent = format(result.output.length)+' characters'
  el('notice').textContent = 'Copying replaces your clipboard with the preview.'
  action.textContent = result.total ? 'Copy redacted text' : 'Copy unchanged text'
  preview.focus()
}
action.onclick = async () => {
  if (!source.hidden) return review()
  try {
    await navigator.clipboard.writeText(preview.textContent)
    action.textContent = 'Copied ✓'
    el('notice').textContent = 'Preview copied. Check the destination before pasting.'
  } catch {
    el('notice').textContent = 'Copy failed. Select the preview and copy manually.'
  }
}
