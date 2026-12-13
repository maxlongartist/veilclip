import {chromium} from 'playwright'
import {createHash} from 'node:crypto'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const dir = resolve('extension')
const id = createHash('sha256').update(dir).digest('hex').slice(0,32).replace(/./g,c=>String.fromCharCode(97+parseInt(c,16)))
const context = await chromium.launchPersistentContext('', {
  channel:'chromium', headless:true, executablePath:process.env.CHROMIUM_BIN,
  args:['--disable-extensions-except='+dir,'--load-extension='+dir]
})
try {
  const page = await context.newPage()
  const errors = []
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>{if (/^https?:/.test(r.url())) errors.push('external request')})
  // Stub writes so the test never alters the desktop clipboard.
  await page.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async value=>{window.copied=value}}}))
  await page.goto('chrome-extension://'+id+'/popup.html')
  page.setDefaultTimeout(3000)
  const button = page.locator('#action')
  assert.equal(await button.isDisabled(),true)
  const capture = async name=>{
    const box = await page.locator('body').boundingBox()
    assert.ok(box.height<=600 && box.width<=420,JSON.stringify(box))
    if(process.env.CAPTURE) await page.screenshot({path:process.env.CAPTURE+'/'+name+'.png',clip:box})
  }
  await capture('input')
  await page.locator('#example').click()
  assert.equal(await page.locator('mark').count(),4)
  await capture('review')
  await button.click()
  assert.equal(await page.evaluate(()=>window.copied),await page.locator('pre').textContent())
  await page.locator('#clear').click()
  await page.locator('textarea').fill('<b>hi</b>\nfoo@example.invalid')
  await button.click()
  assert.equal(await page.locator('pre b').count(),0)
  assert.equal(await page.locator('pre').textContent(),'<b>hi</b>\n[EMAIL 1]')
  assert.equal(await page.locator('textarea').inputValue(),'')
  await page.locator('#clear').click()
  await page.locator('#source').fill('Project Arbor')
  await page.locator('#terms').fill('arbor')
  await button.click()
  assert.equal(await page.locator('pre').textContent(),'Project [CUSTOM 1]')
  await page.evaluate(()=>{navigator.clipboard.writeText=async()=>{throw new Error('denied')}})
  await button.click()
  await page.getByText('Copy failed.',{exact:false}).waitFor()
  await page.locator('#clear').click()
  await page.locator('#source').fill('plain text')
  await button.click()
  assert.equal(await button.textContent(),'Copy unchanged text')
  assert.deepEqual(errors,[])
  console.log('Extension loaded. Example, copy payload, reset, escaping and network checks passed.')
} finally {await context.close()}
