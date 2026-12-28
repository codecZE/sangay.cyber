import { access, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import MarkdownIt from 'markdown-it';
import { parse } from 'yaml';

const source = new URL('../content/blog/', import.meta.url);
const generated = new URL('../.blog-build/', import.meta.url);
const pages = new URL('pages/', generated);
const publicRoot = fileURLToPath(new URL('../public/', import.meta.url));
const imageRoot = resolve(publicRoot, 'blog/images');
const markdown = new MarkdownIt({ html: false });
const escape = markdown.utils.escapeHtml;
const dateFormatter = new Intl.DateTimeFormat('en-NZ', { dateStyle: 'long', timeZone: 'UTC' });

function requiredText(value, field, filename) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new Error(`${filename}: add a value for ${field}.`);
  }
  return value.trim();
}

async function readPost(filename) {
  const slug = filename.slice(0, -3);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    throw new Error(`${filename}: use lowercase letters, numbers and hyphens in the filename.`);
  }

  const document = await readFile(new URL(filename, source), 'utf8');
  const header = document.match(/^---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/);
  if (!header) throw new Error(`${filename}: start with YAML metadata between two --- lines.`);
  const metadata = parse(header[1], { maxAliasCount: 0 });
  const title = requiredText(metadata?.title, 'title', filename);
  const summary = requiredText(metadata?.summary, 'summary', filename);
  const date = requiredText(metadata?.date, 'date', filename);
  const parsedDate = new Date(date + 'T00:00:00Z');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== date) {
    throw new Error(`${filename}: use a valid YYYY-MM-DD date.`);
  }

  let cover = '';
  let coverAlt = '';
  if (metadata.cover) {
    const path = requiredText(metadata.cover, 'cover', filename);
    const url = new URL(path, 'https://portfolio.invalid');
    const imagePath = resolve(publicRoot, '.' + decodeURIComponent(url.pathname));
    if (!path.startsWith('/blog/images/') || !imagePath.startsWith(imageRoot + sep)) {
      throw new Error(`${filename}: put the cover in public/blog/images and use a /blog/images/ URL.`);
    }
    await access(imagePath).catch(() => { throw new Error(`${filename}: cover image is missing at ${path}.`); });
    cover = url.pathname;
    coverAlt = requiredText(metadata.coverAlt, 'coverAlt', filename);
  }

  const body = document.slice(header[0].length).trim();
  if (!body) throw new Error(`${filename}: write the article below the metadata.`);
  return {
    slug, title, summary, date, dateLabel: dateFormatter.format(parsedDate), cover, coverAlt,
    href: `/blog/${slug}/`, html: markdown.render(body),
  };
}

function articlePage({ title, summary, date, dateLabel, cover, coverAlt, html }) {
  const image = cover
    ? `<img class="post-cover" src="${escape(cover)}" alt="${escape(coverAlt)}">`
    : '';
  return `<!doctype html>
<html lang="en-NZ">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#0a0d12">
  <meta name="description" content="${escape(summary)}">
  <title>${escape(title)} | ST Blog</title>
  <link rel="icon" type="image/svg+xml" href="/favicon.svg">
  <link rel="stylesheet" href="/blog/reading.css">
</head>
<body>
  <header class="reading-header">
    <div class="reading-wrap">
      <a class="reading-brand" href="/" aria-label="ST home"><img src="/favicon.svg" width="34" height="34" alt="">ST</a>
      <a class="reading-back" href="/#blog">Back to Blog</a>
    </div>
  </header>
  <main class="reading-wrap">
    <article>
      <header class="post-heading">
        <time datetime="${escape(date)}">${escape(dateLabel)}</time>
        <h1>${escape(title)}</h1>
        <p>${escape(summary)}</p>
      </header>
      ${image}
      <div class="post-body">${html}</div>
    </article>
  </main>
</body>
</html>
`;
}

const filenames = (await readdir(source, { withFileTypes: true }))
  .filter((entry) => entry.isFile() && entry.name.endsWith('.md'))
  .map((entry) => entry.name)
  .sort();
const posts = (await Promise.all(filenames.map(readPost)))
  .sort((first, second) => second.date.localeCompare(first.date) || first.slug.localeCompare(second.slug));

await rm(pages, { recursive: true, force: true });
await mkdir(pages, { recursive: true });
for (const post of posts) {
  const destination = new URL(post.slug + '/', pages);
  await mkdir(destination, { recursive: true });
  await writeFile(new URL('index.html', destination), articlePage(post));
}
const cards = posts.map(({ slug, title, summary, date, dateLabel, cover, coverAlt, href }) =>
  ({ slug, title, summary, date, dateLabel, cover, coverAlt, href }),
);
await writeFile(new URL('posts.json', generated), JSON.stringify(cards));
console.log(`Built ${posts.length} blog post${posts.length === 1 ? '' : 's'}.`);
