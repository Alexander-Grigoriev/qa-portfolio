import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';

// Stands in for the real email service, so no email ever leaves this computer.
// The app must be started with its email service address set to this server.
const HOST = '127.0.0.1';
const PORT = 4010;

export type Email = { to: string; subject: string; text: string };

/** Starts the server once for the whole run. Returns a function that stops it. */
export default async function startEmailServer(): Promise<() => Promise<void>> {
  const inbox: Email[] = [];

  const server = createServer((request, response) => {
    const reply = (status: number, body: unknown) => {
      response.writeHead(status, { 'content-type': 'application/json' });
      response.end(JSON.stringify(body));
    };
    const url = new URL(request.url ?? '/', `http://${HOST}`);

    if (request.method === 'GET' && url.pathname === '/inbox') {
      const to = url.searchParams.get('to');
      return reply(200, inbox.filter((email) => email.to === to));
    }
    if (request.method === 'POST' && url.pathname === '/emails') {
      const chunks: Buffer[] = [];
      request.on('data', (chunk: Buffer) => chunks.push(chunk));
      request.on('end', () => {
        const { to, subject, text } = JSON.parse(Buffer.concat(chunks).toString()) as Email;
        inbox.push({ to: [to].flat().join(','), subject, text });
        reply(200, { id: `fake-email-${inbox.length}` });
      });
      return;
    }
    return reply(404, { message: `Fake email server: unknown request ${url.pathname}` });
  });

  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(PORT, HOST, resolve);
  });
  console.log(`Fake email server is ready on port ${(server.address() as AddressInfo).port}`);

  return () => new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
    server.closeAllConnections();
  });
}

/** All emails sent to one address. Each test uses its own address. */
export async function emailsTo(address: string): Promise<Email[]> {
  const response = await fetch(`http://${HOST}:${PORT}/inbox?to=${encodeURIComponent(address)}`);
  if (!response.ok) throw new Error(`Fake email server answered ${response.status}`);
  return (await response.json()) as Email[];
}
