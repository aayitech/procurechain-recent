import {buildEmails} from './buyer-emails.mjs'
import assert from 'node:assert/strict'
const args = {origin:'https://www.procurechain.online',healthCheck:'https://www.procurechain.online/health-check',result:'{{contact.health_score_band}}',focus:'{{contact.health_identified_area}}',summary:'Prices & <test>',relevance:'Check your quote'}
const messages=buildEmails(args)
assert.equal(Object.keys(messages).length,5)
for (const [name,{subject,html}] of Object.entries(messages)){
 assert(subject && html.includes('{{contact.first_name}}'))
 assert(!html.includes('/book-demo') && !html.includes('/register'))
 const links=[...html.matchAll(/href="([^"]+)"/g)].map(m=>new URL(m[1]))
 assert(links.length && links.every(url=>url.origin===args.origin))
 assert.equal(links[0].pathname,({welcome:'/market-intelligence',invitation:'/health-check',reminder:'/health-check',result:'/market-brief',brief:'/market-brief'})[name])
}
assert(messages.result.html.includes(args.focus)&&messages.result.html.includes(args.result))
assert(messages.brief.html.includes('Prices &amp; &lt;test&gt;'))
for(const change of [{origin:'http://example.com'},{healthCheck:'javascript:alert(1)'},{summary:''},{result:''},{focus:''}])assert.throws(()=>buildEmails({...args,...change}))
console.log('5 body blocks passed destination, content and missing-value tests')
