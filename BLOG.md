# Write and publish a blog post

1. Copy `content/blog/inside-the-portfolio-terminal.md` to a new Markdown file, such as `content/blog/what-i-learnt-from-an-soc-lab.md`. The filename becomes the article URL.
2. Update the title, summary and date at the top. Write the article below the second `---`. Use `##` for article section headings because the page uses the title as its main heading.
3. Put your cover photo in `public/blog/images/` and set `cover: /blog/images/your-photo.webp`. Write a short description in `coverAlt`. You can omit both fields for a text-only post.
4. To place a photo in the article itself, use Markdown image syntax. For example, `![A screenshot of the investigation timeline](/blog/images/timeline.webp)`.

The homepage lists posts by date, newest first. Each post receives its own page at `/blog/<filename>/`.

Install dependencies once after applying the blog update, then build and start the local preview.

```bash
npm ci
npm run build
npm start
```

Visit `http://localhost:8787/#blog`. To publish new or edited posts to the live `sangay` Worker, run:

```bash
npm run deploy -- --name sangay
```
