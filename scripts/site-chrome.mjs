const accountUrl = 'https://api.primeautomation.ai/integrations/chartprime/login?returnTo=%2FhomePage';

const navLinks = [
  ['Dashboard', 'https://www.primeautomation.ai/homePage?signedOut=1'],
  ['Strategies', 'https://login.chartprime.com/login?next=%2Fapi%2Fsignin%2FUEJJbNR1srBINL2Lreq5oUn19W8X3BWulS7k4DrMeZJ&app=app_pa_9f09cd15c6ed'],
  ['Leaderboard', 'https://login.chartprime.com/login?next=%2Fapi%2Fsignin%2F10trpkT7mIdFqZcjAidrQplyVAQPsNjr28JGXIqRrXx&app=app_pa_9f09cd15c6ed'],
  ['Pricing', 'https://www.primeautomation.ai/pricing'],
];

const footerGroups = [
  ['Legal', [
    ['Privacy Policy', 'https://www.primeautomation.ai/privacy'],
    ['Terms of Use', 'https://www.primeautomation.ai/terms'],
    ['Cookie Policy', 'https://www.primeautomation.ai/cookie'],
  ]],
  ['Resources', [
    ['Documentation', 'https://docs.primeautomation.ai/'],
    ['Tutorials', 'https://www.primeautomation.ai/tutorials'],
  ]],
  ['Social', [
    ['TradingView', 'https://www.tradingview.com/u/ChartPrime/#published-scripts'],
    ['YouTube', 'https://www.youtube.com/ChartPrime'],
    ['Discord', 'https://discord.gg/chartprime'],
    ['Twitter', 'https://x.com/ChartPrime?mx=2'],
    ['Facebook', 'https://www.facebook.com/chartprimeindicators/'],
  ]],
];

export function renderSiteHeader(assetPath) {
  return `<header class="site-header">
    <div class="site-container site-header-inner">
      <img class="site-logo" src="${assetPath}/primeautomation-logo.svg" width="173" height="32" alt="Prime Automation">
      <nav class="site-nav" aria-label="Primary">
        ${navLinks.map(([label, url]) => `<a href="${url.replaceAll('&', '&amp;')}">${label}</a>`).join('\n        ')}
      </nav>
      <nav class="site-account" aria-label="Account">
        <a class="site-account-button" href="${accountUrl}">Sign In</a>
        <a class="site-account-button site-account-button--primary" href="${accountUrl}">Sign Up</a>
      </nav>
    </div>
  </header>`;
}

export function renderSiteFooter(assetPath) {
  return `<footer class="site-footer">
    <div class="site-container site-footer-inner">
      <img class="site-footer-logo" src="${assetPath}/primeautomation-logo.svg" width="173" height="32" alt="Prime Automation">
      <nav class="site-footer-links" aria-label="Footer">
        ${footerGroups.map(([heading, links]) => `<div class="site-footer-group">
          <h2>${heading}</h2>
          <ul>
            ${links.map(([label, url]) => `<li><a href="${url}">${label}</a></li>`).join('\n            ')}
          </ul>
        </div>`).join('\n        ')}
      </nav>
    </div>
  </footer>`;
}
