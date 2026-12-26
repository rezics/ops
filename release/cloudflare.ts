import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { stripVTControlCharacters } from 'node:util';
import { read } from '../../rezics-next/tools/release/runtime.ts';

// Only the pinned cf process receives the operator's Cloudflare credentials.
export function cloudflare(args: string[], cwd: string) {
  const privateRoot = process.env.REZICS_SECRETS!;
  const token = read(join(privateRoot, 'rezics-token.json')).token;
  const account = read(join(privateRoot, 'secret.json')).cloudflare.tunnel.accountId;
  if (!token || !account) throw Error('Missing production Cloudflare identity');
  const result = spawnSync('node', [join(process.env.REZICS_OPS!, 'node_modules/.bin/cf'), ...args], {
    cwd,
    encoding: 'utf8',
    timeout: 600000,
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, CLOUDFLARE_API_TOKEN: token, CLOUDFLARE_ACCOUNT_ID: account },
  });
  if (result.status !== 0)
    throw Error('Production Cloudflare command failed. Check operator access and the selected artifact.');
  return stripVTControlCharacters(result.stdout + '\n' + result.stderr);
}

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function activateVersion(worker: string, id: string) {
  if (!uuid.test(id)) throw Error('Expected an exact Worker version ID');
  cloudflare(
    [
      'workers',
      'deployments',
      'create',
      '--worker',
      worker,
      '--strategy',
      'percentage',
      '--versions',
      JSON.stringify([{ version_id: id, percentage: 100 }]),
    ],
    process.cwd(),
  );
  console.log('Activated', worker, id);
}
