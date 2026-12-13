import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {scan, LIMIT} from '../extension/scan.js'

const mask = (label,value) => test(label,()=>{
  const result = scan(value)
  assert.equal(result.total,1)
  assert.ok(!result.output.includes(value))
  assert.equal(result.parts.map(p=>p.text).join(''),result.output)
})
mask('email','demo+logs@example.invalid')
mask('US phone','(202) 555-0143')
mask('IPv4','192.0.2.100')
mask('Ethereum address','0x'+'ab'.repeat(20))
mask('hex key','b3'.repeat(32))
mask('token prefix','gh'+'p_'+'a'.repeat(36))
mask('JWT','eyJ'+'a'.repeat(10)+'.payload.signature')
mask('private block',['-----BEGIN '+'RSA PRIVATE KEY-----','sample','-----END '+'RSA PRIVATE KEY-----'].join('\n'))
test('unclosed block hides remaining text',()=>{
  assert.equal(scan('-----BEGIN '+'PRIVATE KEY-----\nsample\nmore').output,'[PRIVATE KEY 1]')
})
test('home paths',()=>{
  assert.equal(scan('/home/demo/app').output,'/home/[HOME FOLDER 1]/app')
  assert.equal(scan('C:\\Users\\demo\\app').output,'C:\\Users\\[HOME FOLDER 1]\\app')
})
test('repeated values keep their number',()=>{
  assert.equal(scan('192.0.2.4 192.0.2.4').output,'[IP ADDRESS 1] [IP ADDRESS 1]')
})
test('overlapping header and token redact once',()=>{
  const result=scan('Authorization: Bearer '+'gh'+'p_'+'x'.repeat(30)+'\nNext line')
  assert.equal(result.output,'Authorization: [CREDENTIAL 1]\nNext line')
})
test('credential assignment consumes rest of line',()=>{
  assert.equal(scan('access_token = example words, extra\nID').output,'access_token = [CREDENTIAL 1]\nID')
})
test('URL credentials overlapping an email',()=>assert.equal(scan('https://demo:example@site.invalid').output,'https://[CREDENTIAL 1]'))
test('literal terms, case insensitive and Unicode',()=>{
  assert.equal(scan('A+B and 🔐 and abc','a+b, 🔐').output,'[CUSTOM 1] and [CUSTOM 2] and abc')
})
test('ordinary message preserved',()=>assert.equal(scan('Going to lunch at 12:45').total,0))
test('bounded input',()=>{
  for(const v of ['   ','a'.repeat(LIMIT+1),'192.0.2.3 '.repeat(2001)]) assert.throws(()=>scan(v))
  assert.throws(()=>scan('abc','b'.repeat(201)))
})
test('manifest does not request access',()=>{
  const m=JSON.parse(readFileSync('extension/manifest.json'))
  for(const key of ['permissions','host_permissions','content_scripts','background','optional_permissions']) assert.equal(m[key],undefined)
  assert.match(m.content_security_policy.extension_pages,/connect-src 'none'/)
})
