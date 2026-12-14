export type Source = { id: string; name: string; kind: string; pages: number };
export type Citation = {
  id: string;
  name: string;
  url: string;
  picture: boolean;
  catalogue: boolean;
  showPicture?: boolean;
};
export type Preview = {
  sources: Source[];
  turns: { id: string; question: string; reply: string; citations: Citation[] }[];
  suggestions: string[];
  remaining: number;
  expires: number;
};
export const key = 'antbuildz.try-agent.session';
export const local = () =>
  ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname) &&
  location.port === '8081' &&
  location.protocol === 'http:';

export class PreviewError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}
export async function request<T>(
  operation: string,
  token: string,
  body: BodyInit,
  headers: Record<string, string> = {},
): Promise<T> {
  if (!local()) throw new PreviewError('The interactive demo is available in the local preview.', 403);
  let response: Response;
  try {
    response = await fetch('http://127.0.0.1:18783/' + operation, {
      method: 'POST',
      credentials: 'omit',
      cache: 'no-store',
      referrerPolicy: 'no-referrer',
      headers: { 'X-Preview-Session': token, ...headers },
      body,
      signal: AbortSignal.timeout(65000),
    });
  } catch {
    throw new PreviewError(
      'The local demo service could not be reached. Check that it is running and retry.',
      503,
    );
  }
  const result = await response.json();
  if (!response.ok) {
    const message =
      result && typeof result === 'object' && 'error' in result && typeof result.error === 'string'
        ? result.error
        : 'Please try again.';
    throw new PreviewError(message, response.status);
  }
  return result as T;
}
export function event(name: string) {
  if (local()) void request('event', '', JSON.stringify({ event: name })).catch(() => {});
}
