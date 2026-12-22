// The Insight Hub and the procurement portal have different accounts.
// Only the interactive walkthrough can be explored without credentials.
export const buyerSignup = {
  label: 'Register as a buyer',
  description: 'Request quotes and compare bids.',
  href: 'https://portal.procurechain.co.za/signup/organization',
};

export const supplierSignup = {
  label: 'Register as a supplier',
  description: 'Find opportunities and submit bids.',
  href: 'https://portal.procurechain.co.za/signup/supplier',
};

export const portalLogin = {
  label: 'Portal login',
  description: 'Sign in as a buyer or supplier.',
  href: 'https://portal.procurechain.co.za/login',
};

export const interactiveDemo = {
  label: 'Try interactive demo',
  description: 'Explore a sample purchase without signing up.',
  href: 'https://www.procurechain.co.za/products/source-iq/demo',
};

export const demoLogin = {
  label: 'Demo login',
  description: 'For invited demo users.',
  href: 'https://demo.procurechain.co.za/login',
};

export const portalLinks = [buyerSignup, supplierSignup, portalLogin, interactiveDemo];

// The portal uses its Congo French locale. The public walkthrough uses en and fr.
export function portalHref(href: string, locale: string) {
  if (locale === 'fr' && [buyerSignup.href, supplierSignup.href, portalLogin.href].includes(href)) {
    return href + '?lang=fr-CG';
  }
  return href === interactiveDemo.href && (locale === 'en' || locale === 'fr')
    ? href + '?lang=' + locale
    : href;
}
