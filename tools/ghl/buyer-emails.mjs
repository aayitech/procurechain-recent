// Generate GHL email body blocks. Preserve the workflow sender and unsubscribe footer.
// Supply the verified public Hub origin and existing CRM merge fields at export time.
function escapeHtml(value) {
  if (typeof value !== 'string' || !value.trim()) throw Error('Missing email value')
  return value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
}
export function buildEmails({origin,result,focus,summary,relevance,healthCheck}) {
  const hub = new URL(origin)
  const assessment = new URL(healthCheck)
  for (const url of [hub,assessment]) {
    if(url.protocol !== 'https:' || url.username || url.password) throw Error('Use public HTTPS URLs')
  }
  if(hub.href !== hub.origin + '/') throw Error('Expected Hub origin')
  const link = (path,label) => '<a style="color:#075b62;font-weight:bold" href="'+escapeHtml(new URL(path,hub).href)+'">'+label+'</a>'
  return {
    welcome: {
      subject:'Welcome to the ProcureChain Hub',
      html:`<p>Hi {{contact.first_name}},</p>
<p>Have a purchase coming up? Pick one item you buy regularly and check how its price has moved since your last order. That gives you a starting point for comparing supplier quotes.</p>
<p>${link('/market-intelligence','Explore Market Intelligence')}</p>
<p>To see where your team could save time, try the ${link(assessment.href,'Procurement Health Check')}.</p>`
    },
    // Send only if the buyer started and still has no completed assessment.
    reminder: {
      subject:'Ready to finish your Procurement Health Check?',
      html:`<p>Hi {{contact.first_name}},</p>
<p>Once you finish your Health Check, you’ll see your overall result and which part of your purchasing process to review first.</p>
<p>${link(assessment.href,'Open my Health Check')}</p>
<p>If prompted, sign in with the email address you used to start.</p>`
    },
    invitation: {
      subject:'Where does procurement slow down for your team?',
      html:'<p>Hi {{contact.first_name}},</p><p>Think about your last order. Did your team spend more time chasing quotes, waiting for approval or checking delivery dates?</p><p>The free Procurement Health Check helps you choose one area to improve first.</p><p>'+link(assessment.href,'Start my Health Check')+'</p>'
    },
    result: {
      subject:'Your Procurement Health Check result',
      html:`<p>Hi {{contact.first_name}},</p>
<p>Your Procurement Health Check result is <strong>${escapeHtml(result)}</strong>. The first area to review is <strong>${escapeHtml(focus)}</strong>.</p>
<p>Before you request your next quote, open the Market Brief. Check which prices have moved and what to ask your suppliers.</p>
<p>${link('/market-brief','Read my free Market Brief')}</p>
<p>If prompted, ${link('/login','sign in')} with the email you used for your Health Check.</p>
<p>If you’d like to discuss your result in a 20-minute review, reply to this email and we can arrange a time.</p>`
    },
    brief: {
      subject:'Your daily ProcureChain Market Brief',
      html:`<p>Hi {{contact.first_name}},</p><p>${escapeHtml(summary)}</p><p><strong>What this means for your team</strong></p><p>${escapeHtml(relevance)}</p><p>${link('/market-brief','Read the full Market Brief')}</p>`
    }
  }
}
