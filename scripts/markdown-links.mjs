// The guides use ATX headings. Ignore fenced examples when indexing headings and links.
export function markdownLinks(source) {
  const document = source.replace(/^ {0,3}(`{3,}|~{3,})[^\n]*\n[\s\S]*?^ {0,3}\1[ \t]*\r?$/gm, '');
  const headings = new Set();
  for (const [, title] of document.matchAll(/^ {0,3}#{1,6}[ \t]+(.+)$/gm)) {
    const slug = title.trim().replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
      .toLowerCase().replace(/[^\p{L}\p{M}\p{N}_ -]/gu, '').replaceAll(' ', '-');
    let id = slug;
    let duplicate = 0;
    while (headings.has(id)) id = slug + '-' + ++duplicate;
    headings.add(id);
  }

  const links = [];
  for (const match of document.matchAll(/\[[^\]]*\]\((<[^>]+>|[^\s)]+)(?:\s+"[^"]*")?\)/g)) {
    const link = match[1].replace(/^<|>$/g, '');
    if (/^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(link)) continue;
    const [target, fragment = ''] = link.split('#');
    links.push({ link, target: decodeURIComponent(target), fragment: decodeURIComponent(fragment) });
  }
  return { headings, links };
}
