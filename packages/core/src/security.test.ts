import { describe, expect, it } from 'vitest';
import { extendEditorProfile, webProfile } from './profiles';
import { attributeNameAllowed, decodeCssEscapes, urlValueAllowed } from './security';

describe('profile policy helpers', () => {
  it('allows custom metadata only when enabled independently of ARIA attributes', () => {
    const ariaOnly = extendEditorProfile(webProfile, { html: { allowDataAttributes: false } });
    expect(attributeNameAllowed('DATA-course', webProfile)).toBe(true);
    expect(attributeNameAllowed('data-course', ariaOnly)).toBe(false);
    expect(attributeNameAllowed('aria-label', ariaOnly)).toBe(true);
    expect(attributeNameAllowed('description', webProfile)).toBe(false);
  });

  it('distinguishes local links and template slots from absolute URLs in a restricted profile', () => {
    const local = extendEditorProfile(webProfile, { html: { allowedProtocols: [] } });
    for (const value of ['', '#chapter', '/cover', './cover', '../cover', '{{ page.url }}', '[[ page.url ]]', '<% page.url %>']) {
      expect(urlValueAllowed(`  ${value}  `, local), value).toBe(true);
    }
    expect(urlValueAllowed('https://example.org/cover', local)).toBe(false);
    expect(urlValueAllowed('before {{ page.url }}', local)).toBe(false);
    expect(urlValueAllowed('[[ page.url ]] after', local)).toBe(false);
  });

  it('decodes CSS literal escapes and line continuations', () => {
    expect(decodeCssEscapes('a\\-b\\ c')).toBe('a-b c');
    expect(decodeCssEscapes('a\\\r\nb\\\nc')).toBe('abc');
    expect(decodeCssEscapes('\\41\r\n\\000042 c')).toBe('ABc');
  });

  it('keeps Unicode scalar boundaries and replaces invalid code points', () => {
    expect(decodeCssEscapes('\\0 \\D800 \\DFFF \\110000')).toBe('\uFFFD'.repeat(4));
    expect(decodeCssEscapes('\\D7FF \\E000 \\10FFFF')).toBe('\uD7FF\uE000\u{10FFFF}');
  });
});
