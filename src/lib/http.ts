export const json = (body: unknown, status = 200, extraHeaders: Record<string, string> = {}) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store', ...extraHeaders } });
export const isJson = (req: Request) => !!req.headers.get('Content-Type')?.startsWith('application/json');
