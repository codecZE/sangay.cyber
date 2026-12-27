import projects from '../src/projects.json' with { type: 'json' };

export default {
  fetch(request) {
    const path = new URL(request.url).pathname;
    if (path !== '/api/projects') {
      return Response.json({ error: 'Not found' }, { status: 404 });
    }

    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return Response.json({ error: 'Method not allowed' }, {
        status: 405,
        headers: { Allow: 'GET, HEAD' },
      });
    }

    return new Response(request.method === 'HEAD' ? null : JSON.stringify(projects), {
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    });
  },
};
