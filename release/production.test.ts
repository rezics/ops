// The launcher copies this test to an isolated directory with the exact pinned library.
import { expect, test } from 'bun:test';
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { hosted } from './hosted.ts';
import { applications } from './application.ts';
import { updates } from './updates.ts';
import { handbook } from './handbook.ts';

test('hosted operations reject dev candidates before downloading or activating anything', async () => {
  const root = resolve(import.meta.dir, '../../fixture');
  if (process.env.REZICS_SECRETS !== root || process.env.HOME !== resolve(root, '..'))
    throw Error('Use task check with a throwaway profile');
  mkdirSync(root, { mode: 0o700 });
  writeFileSync(
    join(root, 'config.json'),
    JSON.stringify({ context: 'rezics-production', domain: 'rezics.com', configRevision: '1' }),
  );
  const run = {
    path: '.github/workflows/product-build.yml',
    status: 'completed',
    conclusion: 'success',
    event: 'workflow_dispatch',
    head_branch: 'dev',
    head_sha: 'a'.repeat(40),
    run_attempt: 1,
    head_repository: { full_name: 'rezics/rezics-next' },
  };
  writeFileSync(join(root, 'gh'), "#!/bin/sh\necho '" + JSON.stringify(run) + "'\n", { mode: 0o700 });
  const previous = process.env.PATH;
  const transport = process.env.REZICS_DOCKER_HOST;
  try {
    process.env.PATH = root;
    process.env.REZICS_DOCKER_HOST = 'unix:///missing.sock';
    await expect(hosted('deploy', ['account-api', '12'], root)).rejects.toThrow('main build');
    await expect(hosted('migrate', ['platform', '12'], root)).rejects.toThrow('main build');
    expect(existsSync(join(root, 'installed.json'))).toBe(false);
  } finally {
    process.env.PATH = previous;
    if (transport) process.env.REZICS_DOCKER_HOST = transport;
    else delete process.env.REZICS_DOCKER_HOST;
  }
});

test('channel writes require approval and Worker rollback requires an exact version', async () => {
  await expect(applications(['promote', 'vault', '--channel', 'stable'])).rejects.toThrow('--approve');
  await expect(handbook(['rollback', 'latest'])).rejects.toThrow('version ID');
  await expect(updates(['rollback', 'latest'])).rejects.toThrow('version ID');
});
