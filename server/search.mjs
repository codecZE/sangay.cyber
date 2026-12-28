const maxResults = 5;

function searchResponse(body, status = 200, headers = {}) {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store', ...headers } });
}

function readResults(items) {
  const results = new Map();
  for (const item of items) {
    if (typeof item?.title !== 'string' || !item.title.trim() || typeof item.link !== 'string') continue;

    const url = URL.canParse(item.link) ? new URL(item.link) : null;
    if (!url || !['https:', 'http:'].includes(url.protocol) || url.username || url.password || results.has(url.href)) continue;

    results.set(url.href, {
      title: item.title.trim().slice(0, 240),
      href: url.href,
      hostname: url.hostname,
      snippet: typeof item.snippet === 'string' ? item.snippet.trim().slice(0, 400) : '',
    });
    if (results.size === maxResults) break;
  }
  return [...results.values()];
}

export async function googleSearch(request, query, env) {
  if (request.method !== 'GET') {
    return searchResponse({ error: 'Method not allowed' }, 405, { Allow: 'GET' });
  }
  if (!query || query.length > 250) {
    return searchResponse({ error: 'Enter a search query of up to 250 characters.' }, 400);
  }
  const apiKey = env.SERPER_API_KEY?.trim();
  if (!apiKey) {
    return searchResponse({ error: 'Google search needs a Serper API key on this site.' }, 503);
  }

  try {
    const key = request.headers.get('CF-Connecting-IP') ?? 'unknown';
    if (env.SEARCH_RATE_LIMITER && !(await env.SEARCH_RATE_LIMITER.limit({ key })).success) {
      return searchResponse({ error: 'Too many searches. Try again in a minute.' }, 429, { 'Retry-After': '60' });
    }

    const response = await fetch('https://google.serper.dev/search', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        'X-API-KEY': apiKey,
      },
      body: JSON.stringify({ q: query, gl: 'nz', hl: 'en' }),
      redirect: 'manual',
      signal: AbortSignal.timeout(8_000),
    });
    if (response.status === 402) {
      return searchResponse({ error: 'Serper search credits are exhausted.' }, 503);
    }
    if (response.status === 429) {
      return searchResponse({ error: 'Serper is at its search limit. Try again later.' }, 503);
    }
    if (response.status === 401 || response.status === 403) {
      return searchResponse({
        error: `Serper rejected the configured key or account access (HTTP ${response.status}).`,
        upstreamStatus: response.status,
      }, 503);
    }
    if (!response.ok) {
      return searchResponse({ error: 'Google search is temporarily unavailable.' }, 502);
    }

    const payload = await response.json();
    if (Array.isArray(payload?.organic)) {
      return searchResponse({ results: readResults(payload.organic) });
    }
    if (payload?.searchParameters?.type === 'search' && !payload.message) {
      return searchResponse({ results: [] });
    }
    return searchResponse({ error: 'Google search is temporarily unavailable.' }, 502);
  } catch (error) {
    if (error?.name === 'TimeoutError') {
      return searchResponse({ error: 'Google search timed out. Try again.' }, 504);
    }
    return searchResponse({ error: 'Google search is temporarily unavailable.' }, 502);
  }
}
