export function videoId(link) {
  try {
    const url = new URL(link);
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return '';
    const path = url.pathname.replace(/\/$/, '');
    const id = url.hostname === 'youtu.be' ? path.slice(1)
      : /^(www\.|m\.)?youtube\.com$/.test(url.hostname)
        ? path === '/watch' ? url.searchParams.get('v') : path.match(/^\/(?:embed|shorts|live)\/([\w-]+)$/)?.[1]
        : '';
    return /^[\w-]{11}$/.test(id || '') ? id : '';
  } catch { return ''; }
}

