import projects from '../src/projects.json' with { type: 'json' };
import { googleSearch } from './search.mjs';

const projectCatalogue = JSON.stringify(projects);

export default {
  fetch(request, env = {}) {
    const url = new URL(request.url);
    if (url.pathname === '/api/search') {
      return googleSearch(request, url.searchParams.get('q')?.trim(), env);
    }
    if (url.pathname !== '/api/projects') {
      return Response.json({ error: 'Not found' }, { status: 404 });
    }

    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return Response.json({ error: 'Method not allowed' }, {
        status: 405,
        headers: { Allow: 'GET, HEAD' },
      });
    }

    return new Response(request.method === 'HEAD' ? null : projectCatalogue, {
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    });
  },
};
