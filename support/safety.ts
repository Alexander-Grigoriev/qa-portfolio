// The tests create purchases and codes, so they must never reach a real site.
const LOCAL_HOSTS = ['localhost', '127.0.0.1'];

/** Returns the address if it is on this computer, otherwise stops the run. */
function requireLocal(name: string, address: string): string {
  const host = URL.canParse(address) ? new URL(address).hostname : '(not a valid address)';
  // Compare the whole host name: "localhost.example.com" is not local.
  if (!LOCAL_HOSTS.includes(host)) {
    throw new Error(
      `Tests stopped: ${name} must be a local address, but its host is ${host}. ` +
        `Allowed hosts: ${LOCAL_HOSTS.join(', ')}.`,
    );
  }
  return address;
}

export const appUrl = requireLocal('APP_URL', process.env.APP_URL ?? 'http://localhost:3100');
export const supabaseUrl = requireLocal(
  'SUPABASE_URL',
  process.env.SUPABASE_URL ?? 'http://127.0.0.1:54321',
);
