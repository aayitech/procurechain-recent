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
    invitation: {
      subject:'Where does procurement slow down for your team?',
      html:'<p>Hi {{contact.first_name}},</p><p>Take the free Procurement Health Check to see which part of your purchasing process deserves attention first.</p><p>'+link(assessment.href,'Start my Health Check')+'</p>'
    },
    result: {
      subject:'Your Procurement Health Check result and free Hub access',
      html:`<p>Hi {{contact.first_name}},</p>
<p>Your Procurement Health Check result is <strong>${escapeHtml(result)}</strong>. The first area to review is <strong>${escapeHtml(focus)}</strong>.</p>
<p>Think of your last purchase. Where did your team have to wait, chase an update or redo a step? Start there when you review this result.</p>
<p>${link('/register','Create my free Intelligent Hub account')}</p>
<p>Already registered? ${link('/login','Sign in')} and open the Market Brief to see what could affect your next purchase.</p>
<p>If you would like to discuss your result, you can also ${link('/book-demo','request a conversation')}.</p>`
    },
    brief: {
      subject:'Your daily ProcureChain Market Brief',
      html:`<p>Hi {{contact.first_name}},</p><p>${escapeHtml(summary)}</p><p><strong>What this means for your team</strong></p><p>${escapeHtml(relevance)}</p><p>${link('/market-brief','Read the full Market Brief')}</p>`
    }
  }
}
