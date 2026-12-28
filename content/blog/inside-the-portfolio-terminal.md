---
title: Inside the portfolio terminal
date: 2026-12-28
summary: How the terminal brings project browsing and inline Google search into this portfolio.
cover: /blog/images/portfolio-terminal.png
coverAlt: The portfolio terminal showing the whoami command and its response.
---

The terminal gives visitors a second way to explore the portfolio. Start with `help` for the command list, `projects web` to list web case studies, or `open blog` to jump to the blog.

## How a search works

Type `google Jobs in Auckland` and the Angular frontend sends the query to the site's Cloudflare Worker. The Worker calls Serper and returns the result titles, links and snippets. The API key stays on the Worker, and the results appear in the terminal.

## Keyboard shortcuts

- **Enter** runs the current command.
- **Up** and **Down** recall recent commands.
- **Tab** completes a command when there is a unique match.
