const MAX_EXPORT_BYTES = 12 * 1024 * 1024;

/** Read only Google's export for an explicitly linked, already shareable workbook. */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id') ?? '';
  if (!/^[\w-]{15,150}$/.test(id)) {
    return new Response('Invalid Google Sheet link.', { status: 400 });
  }

  try {
    const upstream = await fetch(`https://docs.google.com/spreadsheets/d/${id}/export?format=xlsx`, {
      redirect: 'manual',
      cache: 'no-store',
      signal: AbortSignal.timeout(15_000),
    });

    // Google may serve the export from a separate Google download host.
    const location = upstream.headers.get('location');
    let result = upstream;
    if (location && upstream.status >= 300 && upstream.status < 400) {
      const download = new URL(location);
      if (download.protocol !== 'https:' || !/^[\w-]+\.googleusercontent\.com$/.test(download.hostname) ||
          download.username || download.password || download.port) {
        return new Response('Google Sheet access is unavailable.', { status: 403 });
      }
      result = await fetch(download, { redirect: 'manual', cache: 'no-store', signal: AbortSignal.timeout(15_000) });
    }

    if ([401, 403, 404, 410].includes(result.status)) {
      return new Response('Google Sheet access is unavailable.', { status: 403 });
    }
    if (!result.ok || !result.body) return new Response('Google did not return the sheet.', { status: 502 });
    if (result.headers.get('content-type')?.includes('text/html')) {
      return new Response('Google Sheet access is unavailable.', { status: 403 });
    }

    const reader = result.body.getReader();
    const chunks: Uint8Array<ArrayBuffer>[] = [];
    let size = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_EXPORT_BYTES) {
        await reader.cancel();
        return new Response('This workbook exceeds the Console preview size limit.', { status: 413 });
      }
      chunks.push(Uint8Array.from(value));
    }

    const headers = new Headers({
      'Content-Type': 'application/octet-stream',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    });
    const disposition = result.headers.get('content-disposition') ?? '';
    const name = disposition.match(/filename\*=UTF-8''([^;]+)/i)?.[1] ??
      encodeURIComponent(disposition.match(/filename="([^"]+)"/i)?.[1] ?? '');
    if (name && /^[a-z0-9%._!~*'()\-]+$/i.test(name)) headers.set('x-workbook-name', name);
    return new Response(new Blob(chunks), { headers });
  } catch {
    return new Response('Google could not be reached. Try again shortly.', { status: 502 });
  }
}
