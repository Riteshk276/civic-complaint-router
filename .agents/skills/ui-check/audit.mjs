/* global document, getComputedStyle, innerHeight, innerWidth, NodeFilter */

export function auditScreen({ budget, primarySelector = '[data-primary]' } = {}) {
  const findings = new Set();
  const visible = element => {
    if (element.matches('.skip-link:not(:focus)')) return false;
    for (let closed = element.closest('details:not([open])'); closed; closed = closed.parentElement?.closest('details:not([open])')) {
      if (!closed.querySelector(':scope > summary')?.contains(element)) return false;
    }
    return element.getClientRects().length > 0 && getComputedStyle(element).visibility === 'visible';
  };
  const scroll = document.documentElement.scrollHeight - innerHeight;
  const buffer = budget ?? (innerWidth === 360 && document.body.dataset.layout !== 'step' ? 160 : 0);
  if (document.documentElement.scrollWidth > innerWidth) findings.add('Sideways page scroll');
  if (scroll > buffer) findings.add(`Default vertical scroll: ${scroll}px, budget ${buffer}px`);
  const primary = document.querySelector(primarySelector);
  const rail = document.querySelector('.rail, .main-menu');
  const fixedRail = rail && getComputedStyle(rail).position === 'fixed';
  const visibleBottom = fixedRail ? rail.getBoundingClientRect().top : innerHeight;
  if (primary && visible(primary) && primary.getBoundingClientRect().bottom > visibleBottom) {
    findings.add('Primary action below the usable first view');
  }
  for (const job of document.querySelectorAll('[data-job]')) {
    if (!visible(job)) continue;
    const title = job.querySelector('h1, h2, h3');
    if (!title?.textContent.trim() || !visible(title)) findings.add('Missing job title');
    for (const label of ['Agency', 'Who has it now', 'Status']) {
      const term = [...job.querySelectorAll('dt')].find(dt => dt.textContent.trim() === label);
      if (!term || !visible(term) || !term.nextElementSibling?.textContent.trim()) findings.add(`Missing job field: ${label}`);
    }
  }
  for (const pair of document.querySelectorAll('[data-groups]')) {
    const columns = [...pair.children];
    const populated = columns.filter(column => column.classList.contains('has-jobs'));
    const [first, second] = populated.length === 1 ? columns.slice(1) : columns;
    if (second && second.getBoundingClientRect().left <= first.getBoundingClientRect().left) findings.add('Groups are stacked');
  }
  for (const history of document.querySelectorAll('[data-history]')) {
    if (!visible(history)) continue;
    const count = history.querySelectorAll(':scope > li').length;
    const disclosure = history.nextElementSibling;
    const hasMore = disclosure?.matches('details') && disclosure.querySelector('summary')?.textContent.includes('Show all');
    if (count > 3 || (hasMore && count !== 3)) findings.add('Check history preview');
  }
  for (const control of document.querySelectorAll('a[href], button, input, textarea, select, summary')) {
    if (!visible(control)) continue;
    const target = control.matches('input[type=checkbox]') ? control.labels[0] ?? control : control;
    const rect = target.getBoundingClientRect();
    if (rect.width < 44 || rect.height < 44) findings.add(`Small target: ${control.innerText?.trim() || control.tagName}`);
  }

  // Images, translucent layers and native states need visual review.
  const rgb = value => value.match(/[\d.]+/g)?.map(Number);
  const luminance = colour => colour.slice(0, 3).map(channel => {
    const v = channel / 255;
    return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
  }).reduce((sum, v, i) => sum + v * [.2126, .7152, .0722][i], 0);
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const label = node.textContent.trim();
    const element = node.parentElement;
    if (!label || element.closest('script, style') || !visible(element)) continue;
    const style = getComputedStyle(element);
    if (parseFloat(style.fontSize) < 14) findings.add(`Small text: ${label}`);
    let background = [255, 255, 255];
    for (let ancestor = element; ancestor; ancestor = ancestor.parentElement) {
      const paint = rgb(getComputedStyle(ancestor).backgroundColor);
      if (paint && (paint[3] ?? 1) === 1) {
        background = paint;
        break;
      }
    }
    const values = [luminance(rgb(style.color)), luminance(background)];
    const ratio = (Math.max(...values) + .05) / (Math.min(...values) + .05);
    if (ratio < 4.5) findings.add(`Low contrast (${ratio.toFixed(2)}:1): ${label}`);
  }
  return { scroll, findings: [...findings] };
}
