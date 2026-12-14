import { readFile, writeFile } from 'node:fs/promises';

const indexFile = new URL('../index.html', import.meta.url);
const snapshotFile = new URL('../social-stats.json', import.meta.url);
const publishedSnapshot = 'https://me.yuvathy.in/social-stats.json';
const youtubeHandle = 'yuvathy_with_bharathy';
const instagramHandle = 'yuvathy_with_bharathy';
const statTag = /<(span|strong|time) data-stat="([\w.-]+)"( data-compact| datetime="[\d-]+"| hidden)?>[^<]*<\/\1>/g;
const number = new Intl.NumberFormat('en-US');
const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });
const date = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' });
const checkedAt = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format();

function parseCount(value) {
  const count = typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : value;
  return Number.isSafeInteger(count) && count >= 0 ? count : null;
}

function isDate(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value));
}

async function readJson(url, headers) {
  const response = await fetch(url, {
    headers,
    redirect: 'error',
    signal: AbortSignal.timeout(12_000),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`, { cause: response.status });
  return response.json();
}

async function readYouTube(apiKey, videoIds) {
  const headers = { 'x-goog-api-key': apiKey };
  const api = 'https://youtube.googleapis.com/youtube/v3/';
  const channelUrl = new URL('channels', api);
  channelUrl.search = new URLSearchParams({
    forHandle: youtubeHandle,
    part: 'statistics',
    fields: 'items(id,statistics(viewCount,subscriberCount,hiddenSubscriberCount,videoCount))',
  });
  const result = await readJson(channelUrl, headers);
  const [channel] = result.items ?? [];
  const stats = channel?.statistics;
  if (!channel?.id || parseCount(stats?.viewCount) === null || parseCount(stats?.videoCount) === null) {
    throw new Error('YouTube returned no channel totals');
  }

  const shorts = {};
  // videos.list accepts up to 50 IDs at a time.
  for (let offset = 0; offset < videoIds.length; offset += 50) {
    const batch = videoIds.slice(offset, offset + 50);
    const videosUrl = new URL('videos', api);
    videosUrl.search = new URLSearchParams({
      id: batch.join(','),
      part: 'snippet,statistics',
      fields: 'items(id,snippet(channelId),statistics(viewCount,likeCount))',
    });
    const videos = await readJson(videosUrl, headers);
    if (!Array.isArray(videos.items)) throw new Error('YouTube returned an invalid video list');
    for (const video of videos.items) {
      if (!batch.includes(video.id) || video.snippet?.channelId !== channel.id) continue;
      shorts[video.id] = {
        views: parseCount(video.statistics?.viewCount),
        likes: parseCount(video.statistics?.likeCount),
      };
    }
  }

  return {
    checkedAt,
    views: parseCount(stats.viewCount),
    subscribers: stats.hiddenSubscriberCount ? null : parseCount(stats.subscriberCount),
    uploads: parseCount(stats.videoCount),
    shorts,
  };
}

async function readInstagramProfile(headers) {
  const api = 'https://graph.facebook.com/v27.0/';
  const assignedUrl = new URL('me/assigned_instagram_accounts', api);
  assignedUrl.searchParams.set('fields', 'id,username');
  let assigned;
  try {
    assigned = await readJson(assignedUrl, headers);
  } catch (error) {
    if (![400, 401, 403].includes(error.cause)) throw error;
    // Existing Instagram Login apps use a different token and API host.
    const legacyUrl = new URL('https://graph.instagram.com/v27.0/me');
    legacyUrl.searchParams.set('fields', 'username,followers_count');
    const profile = await readJson(legacyUrl, headers);
    return Array.isArray(profile.data) ? profile.data[0] : profile;
  }

  const account = assigned.data?.find(({ username }) => username?.toLowerCase() === instagramHandle);
  if (typeof account?.id !== 'string' || !/^\d+$/.test(account.id)) {
    throw new Error('The Meta token has no access to the expected Instagram account');
  }
  const profileUrl = new URL(account.id, api);
  profileUrl.searchParams.set('fields', 'username,followers_count');
  return readJson(profileUrl, headers);
}

async function readInstagram(token) {
  const account = await readInstagramProfile({ Authorization: `Bearer ${token}` });
  if (account?.username?.toLowerCase() !== instagramHandle) {
    throw new Error('Instagram returned a different account');
  }
  const followers = parseCount(account.followers_count);
  if (followers === null) throw new Error('Instagram returned no follower count');
  return { checkedAt, followers };
}

function renderStats(html, snapshot) {
  return html.replace(statTag, (_match, tag, key, modifier) => {
    const value = key.split('.').reduce((entry, field) => (
      Object.hasOwn(entry ?? {}, field) ? entry[field] : undefined
    ), snapshot);
    if (tag === 'time') {
      return isDate(value)
        ? `<time data-stat="${key}" datetime="${value}">Updated ${date.format(new Date(value))}</time>`
        : `<time data-stat="${key}" hidden></time>`;
    }
    const count = parseCount(value);
    const publicLabel = typeof value === 'string' && /^\d{1,3}(?:\.\d{1,2})?[KMB]$/.test(value);
    const formatter = modifier === ' data-compact' ? compact : number;
    let label = publicLabel ? value : '—';
    if (count !== null) label = formatter.format(count);
    return `<${tag} data-stat="${key}"${modifier ?? ''}>${label}</${tag}>`;
  });
}

const html = await readFile(indexFile, 'utf8');
const snapshot = JSON.parse(await readFile(snapshotFile, 'utf8'));
const platforms = ['youtube', 'instagram'];

if (process.argv.includes('--refresh')) {
  if (process.argv.includes('--use-published')) {
    try {
      const previous = await readJson(publishedSnapshot);
      for (const platform of platforms) {
        const entry = previous[platform];
        if (isDate(entry?.checkedAt) && entry.checkedAt <= checkedAt && entry.checkedAt >= (snapshot[platform]?.checkedAt ?? '')) {
          snapshot[platform] = entry;
        }
      }
    } catch {
      console.log('Published counts unavailable. Using the repository snapshot.');
    }
  }

  const videoIds = [...new Set([...html.matchAll(/data-stat="youtube\.shorts\.([\w-]{11})\./g)].map((match) => match[1]))];
  const { YOUTUBE_API_KEY, INSTAGRAM_ACCESS_TOKEN } = process.env;
  const sources = {
    youtube: YOUTUBE_API_KEY && (() => readYouTube(YOUTUBE_API_KEY, videoIds)),
    instagram: INSTAGRAM_ACCESS_TOKEN && (() => readInstagram(INSTAGRAM_ACCESS_TOKEN)),
  };

  await Promise.all(platforms.map(async (platform) => {
    const refresh = sources[platform];
    if (refresh) {
      try {
        snapshot[platform] = await refresh();
        console.log(`Refreshed ${platform} counts.`);
      } catch {
        console.warn(`Could not refresh ${platform}. Check its credential and API access.`);
      }
    } else {
      console.log(`Using the saved ${platform} counts.`);
    }

    const savedDate = snapshot[platform]?.checkedAt;
    if (!isDate(savedDate) || Date.parse(checkedAt) - Date.parse(savedDate) >= 30 * 86_400_000) {
      delete snapshot[platform];
    }
  }));

  await writeFile(snapshotFile, `${JSON.stringify(snapshot, null, 2)}\n`);
}

const rendered = renderStats(html, snapshot);
if (rendered !== html) await writeFile(indexFile, rendered);
