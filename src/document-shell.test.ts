import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

describe('document shell', () => {
  it('provides a root element and an accessible document language', () => {
    const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
    expect(html).toContain('lang="en"');
    expect(html).toContain('id="root"');
  });
});
