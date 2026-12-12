import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { groups } = JSON.parse(
  await fs.readFile(path.join(root, 'assets/research.json'), 'utf8')
);
const externalLinkAttributes = 'target="_blank" rel="noopener noreferrer"';
const noteDivider = '<span class="note-divider" aria-hidden="true">·</span>';
const imageDescriptions = {
  geoformer: 'Theoretical trade-off among invariance, scalability and discriminability, via pointwise collapse and spatial blindness.',
  'dynamic-invariance': 'Colored feature transport under rotation and mirroring from Fig. 5(a) and (b).',
  'gated-transformers': 'Under a shared hidden dimension, fixed depth and common Value-channel budget, the gated-to-ungated minimum FFN-width ratio tends to zero as approximation accuracy improves.',
  gauge: 'Original, intervened and composed trajectories across the world and its representation.'
};
const htmlEntities = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
};

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => htmlEntities[character]);
}

function renderNote(note) {
  if (typeof note === 'string') return `<span>${escapeHtml(note)}</span>`;
  if (note.href) return `<span>${escapeHtml(note.prefix)} <a href="${escapeHtml(note.href)}" ${externalLinkAttributes}>${escapeHtml(note.label)}</a></span>`;
  const links = note.links
    .map(link => `<a href="${escapeHtml(link.href)}" ${externalLinkAttributes}>${escapeHtml(link.label)}</a>`);
  return `<span>${escapeHtml(note.label)}：${links.join(` ${noteDivider} `)}</span>`;
}

function renderPaper(paper, groupId) {
  const mainLink = paper.links.find(link => link.label === 'Paper') || paper.links[0];
  const imageDescription = imageDescriptions[paper.id] || `Figure from ${paper.title}`;
  const loading = groupId === 'foundational' ? 'eager' : 'lazy';
  const authors = paper.authors
    ? `<p class="paper-authors">${escapeHtml(paper.authors).replace(/#/g, '<sup>#</sup>')}</p>`
    : '';
  const year = paper.year ? `, ${escapeHtml(paper.year)}` : '';
  const noteItems = (paper.notes || [])
    .map(renderNote)
    .join(noteDivider);
  const notes = noteItems ? `<p class="paper-notes">${noteItems}</p>` : '';
  const links = paper.links
    .map(link => `<a href="${escapeHtml(link.href)}" ${externalLinkAttributes}>${escapeHtml(link.label)}</a>`)
    .join('');

  return `<article class="paper" id="paper-${escapeHtml(paper.id)}">
<figure class="paper-figure"><a href="${escapeHtml(mainLink.href)}" ${externalLinkAttributes} tabindex="-1"><img src="${escapeHtml(paper.image)}" alt="${escapeHtml(imageDescription)}" width="1000" height="420" loading="${loading}" decoding="async"></a></figure>
<div class="paper-copy">
<h4 class="paper-title"><a href="${escapeHtml(mainLink.href)}" ${externalLinkAttributes}>${escapeHtml(paper.title)}</a></h4>
${authors}
<p class="paper-venue"><em>${escapeHtml(paper.venueName || paper.venue)}</em>${year}</p>
${notes}
<div class="paper-links">${links}</div></div>
</article>`;
}

function renderGroup(group) {
  const hidden = group.id === 'foundational' ? '' : ' hidden';
  const papers = group.papers
    .filter(paper => !paper.hidden)
    .map(paper => renderPaper(paper, group.id))
    .join('\n');

  return `
<section class="paper-panel" id="panel-${group.id}" role="tabpanel" aria-labelledby="tab-${group.id}" tabindex="0"${hidden}>
<h3 class="sr-only">${escapeHtml(group.context)}</h3><div class="paper-list">
${papers}
</div></section>`;
}

const markup = groups.map(renderGroup).join('\n');
const input = process.argv[2] || path.join(root, 'index.htm');
const output = process.argv[3] || input;
const source = await fs.readFile(input, 'utf8');

if (!source.includes('<!-- research-panels:start -->') || !source.includes('<!-- research-panels:end -->')) {
  throw new Error('Missing research panel markers');
}

const result = source.replace(
  /<!-- research-panels:start -->[\s\S]*?<!-- research-panels:end -->/,
  `<!-- research-panels:start -->\n${markup}\n<!-- research-panels:end -->`
);
await fs.writeFile(output, result);
