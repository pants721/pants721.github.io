// Top tracks from Spotify over the last ~4 weeks, fetched once at build time.
//
// Endpoint: GET /me/top/tracks?time_range=short_term (scope user-top-read),
// checked against the Personal-tier OpenAPI spec:
// https://developer.spotify.com/reference/web-api/open-api-schema-personal.yaml
//
// Needs SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET and SPOTIFY_REFRESH_TOKEN in
// .env (locally) or as build secrets (on the host); see scripts/spotify-auth.ts.
// The secret is only used here, at build time; it never reaches the browser.
// On any failure the list is empty, the homepage hides it, and the build log
// says why.

export interface Track {
  title: string;
  artist: string;
  /** Link back to the track on Spotify (required by Spotify's guidelines). */
  url: string;
}

const LIMIT = 3; // 1–50
const MAX_RETRIES = 3;

class SpotifyError extends Error {}

function explain(status: number, body: any, what: string): string {
  const msg = body?.error?.message ?? body?.error_description ?? body?.error ?? '';
  switch (status) {
    case 400:
      return `${what}: bad request (${msg}). If this is the token step, the refresh token may be revoked; re-run scripts/spotify-auth.ts.`;
    case 401:
      return `${what}: unauthorized (${msg}). The access token was rejected; re-run scripts/spotify-auth.ts.`;
    case 403:
      return `${what}: forbidden (${msg}). Likely causes: the app owner's account isn't Premium, ` +
        `the signed-in user isn't on the app's User Management allowlist, or the token lacks the user-top-read scope.`;
    case 404:
      return `${what}: not found (${msg}).`;
    case 429:
      return `${what}: rate limited (${msg}).`;
    default:
      return `${what}: HTTP ${status}${msg ? ` (${msg})` : ''}${status >= 500 ? '; Spotify is having trouble, try again later.' : '.'}`;
  }
}

/** Fetch with Spotify's 429 handling: stop on QUOTA_EXCEEDED, otherwise wait Retry-After and retry a few times. */
async function spotifyFetch(url: string, init: RequestInit, what: string): Promise<any> {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, { ...init, signal: AbortSignal.timeout(10_000) });
    const body = await res.json().catch(() => null);
    if (res.ok) return body;

    if (res.status === 429) {
      const reason = body?.reason ?? body?.error?.reason;
      if (reason === 'QUOTA_EXCEEDED') {
        throw new SpotifyError(`${what}: request quota exceeded (QUOTA_EXCEEDED); not retrying. It resets on Spotify's schedule.`);
      }
      if (attempt < MAX_RETRIES) {
        const wait = Math.min(Number(res.headers.get('Retry-After') ?? 1), 30);
        console.warn(`[spotify] ${what}: rate limited, retrying in ${wait}s`);
        await new Promise(r => setTimeout(r, wait * 1000));
        continue;
      }
    }
    throw new SpotifyError(explain(res.status, body, what));
  }
}

async function accessToken(): Promise<string> {
  const id = import.meta.env.SPOTIFY_CLIENT_ID;
  const secret = import.meta.env.SPOTIFY_CLIENT_SECRET;
  const refresh = import.meta.env.SPOTIFY_REFRESH_TOKEN;
  if (!id || !secret || !refresh) {
    throw new SpotifyError('credentials not set (SPOTIFY_CLIENT_ID / SPOTIFY_CLIENT_SECRET / SPOTIFY_REFRESH_TOKEN)');
  }
  const json = await spotifyFetch(
    'https://accounts.spotify.com/api/token',
    {
      method: 'POST',
      headers: {
        Authorization: 'Basic ' + btoa(`${id}:${secret}`),
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: refresh }),
    },
    'refreshing access token',
  );
  return json.access_token;
}

async function fetchTopTracks(): Promise<Track[]> {
  try {
    const token = await accessToken();
    const json = await spotifyFetch(
      `https://api.spotify.com/v1/me/top/tracks?time_range=short_term&limit=${LIMIT}`,
      { headers: { Authorization: `Bearer ${token}` } },
      'getting top tracks',
    );
    return (json.items ?? [])
      .filter((t: any) => t?.external_urls?.spotify)
      .map((t: any) => ({
        title: t.name,
        artist: (t.artists ?? []).map((a: any) => a.name).join(', '),
        url: t.external_urls.spotify,
      }));
  } catch (err) {
    console.warn(`[spotify] could not load top tracks: ${(err as Error).message}`);
    return [];
  }
}

/** Your most played tracks of the last ~4 weeks, most played first. */
export const topTracks = await fetchTopTracks();
