import { preview } from 'vite'

/* Serves dist/ on a free port and returns the URL plus a close function. */
export async function serve() {
  const server = await preview({ preview: { port: 4317, host: '127.0.0.1' }, logLevel: 'warn' })
  return { url: server.resolvedUrls.local[0], close: () => server.close() }
}
