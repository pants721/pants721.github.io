// One-time helper: get a Spotify refresh token for the site's build.
//
// 1. Create an app at https://developer.spotify.com/dashboard
//    - Redirect URI: http://127.0.0.1:8888/callback
//    - API: Web API
// 2. Put its Client ID and Client Secret in .env:
//      SPOTIFY_CLIENT_ID=...
//      SPOTIFY_CLIENT_SECRET=...
// 3. Run:  bun scripts/spotify-auth.ts
//    Open the printed link, approve, and the script prints the
//    SPOTIFY_REFRESH_TOKEN line to add to .env.

const id = process.env.SPOTIFY_CLIENT_ID;
const secret = process.env.SPOTIFY_CLIENT_SECRET;
if (!id || !secret) {
  console.error('Set SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET in .env first.');
  process.exit(1);
}

const redirect = 'http://127.0.0.1:8888/callback';
const state = crypto.randomUUID();
const authUrl =
  'https://accounts.spotify.com/authorize?' +
  new URLSearchParams({
    client_id: id,
    response_type: 'code',
    redirect_uri: redirect,
    scope: 'user-top-read',
    state,
  });

console.log('\nOpen this link and approve:\n\n' + authUrl + '\n');

const server = Bun.serve({
  hostname: '127.0.0.1',
  port: 8888,
  async fetch(req) {
    const url = new URL(req.url);
    if (url.pathname !== '/callback') return new Response('not found', { status: 404 });
    if (url.searchParams.get('state') !== state) return new Response('state mismatch', { status: 400 });
    const code = url.searchParams.get('code');
    if (!code) return new Response(`denied: ${url.searchParams.get('error')}`, { status: 400 });

    const res = await fetch('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: {
        Authorization: 'Basic ' + btoa(`${id}:${secret}`),
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({ grant_type: 'authorization_code', code, redirect_uri: redirect }),
    });
    const json = await res.json();
    if (!res.ok || !json.refresh_token) {
      console.error('Token exchange failed:', json);
      setTimeout(() => process.exit(1), 100);
      return new Response('token exchange failed; see terminal', { status: 500 });
    }
    console.log('Add this line to .env:\n\nSPOTIFY_REFRESH_TOKEN=' + json.refresh_token + '\n');
    setTimeout(() => { server.stop(); process.exit(0); }, 100);
    return new Response('done, you can close this tab.');
  },
});
