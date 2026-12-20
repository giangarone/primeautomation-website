const accountUrl = 'https://api.primeautomation.ai/integrations/chartprime/login?returnTo=%2FhomePage';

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
      <nav class="site-account" aria-label="Account">
        <a class="site-account-button" href="${accountUrl}">Sign In</a>
        <a class="site-account-button site-account-button--primary" href="${accountUrl}">Sign Up</a>
      </nav>
    </div>
  </header>`;
}

export function renderSiteFooter() {
  return `<footer class="site-footer">
    <nav class="site-container site-footer-links" aria-label="Footer">
      ${footerGroups.map(([heading, links]) => `<div class="site-footer-group">
        <h2>${heading}</h2>
        <ul>
          ${links.map(([label, url]) => `<li><a href="${url}">${label}</a></li>`).join('\n          ')}
        </ul>
      </div>`).join('\n      ')}
    </nav>
  </footer>`;
}
