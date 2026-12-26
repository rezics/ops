import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import {
  channels,
  compare,
  releasePage,
  repository,
  tag,
  verifyIndex,
  type ApplicationRelease,
  type Envelope,
  type Product,
  type Track,
} from '../../rezics-next/packages/updater/src/index.ts';
import { current, download } from '../../rezics-next/packages/updater/src/client.ts';
import { issue, signed } from './app-sign.ts';
import { run } from '../../rezics-next/tools/release/runtime.ts';

import { source, head, candidate, same } from '../../rezics-next/tools/release/application.ts';
import { products } from '../../rezics-next/packages/updater/src/index.ts';
const applicationUsage =
  'Use task application -- publish|promote|renew|withdraw browser|vault [absolute-directory] --channel CHANNEL [--preview] --approve';
const api = 'repos/' + repository;
const ghRelease = (...args: string[]) => run(['gh', 'release', ...args, '--repo', repository]);
type Remote = {
  draft: boolean;
  immutable: boolean;
  prerelease: boolean;
  tag_name: string;
  assets: { name: string; size: number; digest: string; state: string }[];
};
function inspect(name: string) {
  const id = ghRelease('view', name, '--json', 'databaseId', '--jq', '.databaseId');
  return JSON.parse(run(['gh', 'api', api + '/releases/' + id])) as Remote;
}

function publishAssets(product: Product, r: ApplicationRelease, dir?: string) {
  const name = tag(product, r.version);
  const title =
    'REZICS ' +
    product[0]!.toUpperCase() +
    product.slice(1) +
    ' ' +
    r.version +
    (r.preview ? ' · Testing preview' : '');
  const manifest =
    JSON.stringify(signed(product, JSON.stringify({ schema: 'rezics.release.v1', product, release: r }))) + '\n';
  const files = [
    ...r.assets,
    {
      name: 'manifest.json',
      bytes: Buffer.byteLength(manifest),
      sha256: createHash('sha256').update(manifest).digest('hex'),
    },
  ];
  function verify(remote: Remote) {
    if (
      remote.tag_name !== name ||
      remote.assets.length !== files.length ||
      !files.every((file) =>
        remote.assets.some(
          (asset) =>
            asset.name === file.name &&
            asset.size === file.bytes &&
            asset.state === 'uploaded' &&
            asset.digest === 'sha256:' + file.sha256,
        ),
      )
    )
      throw Error('Release assets differ. Inspect the draft before retrying.');
  }
  let remote: Remote;
  try {
    remote = inspect(name);
  } catch (error) {
    if (!dir) throw error;
    const temp = resolve(import.meta.dir, '../.temp');
    mkdirSync(temp, { recursive: true });
    const work = mkdtempSync(join(temp, 'publish-'));
    try {
      const file = join(work, 'manifest.json');
      writeFileSync(file, manifest);
      ghRelease(
        'create',
        name,
        '--target',
        'main',
        '--draft',
        '--prerelease',
        '--latest=false',
        '--title',
        title,
        '--notes-file',
        join(dir, 'notes.md'),
        file,
        ...r.assets.map((a) => join(dir, a.name)),
      );
    } finally {
      rmSync(work, { force: true, recursive: true });
    }
    remote = inspect(name);
  }
  verify(remote);
  if (dir && remote.draft) {
    ghRelease(
      'edit',
      name,
      '--title',
      title,
      '--notes-file',
      join(dir, 'notes.md'),
      '--draft=false',
      '--prerelease',
      '--latest=false',
    );
    remote = inspect(name);
    verify(remote);
  }
  if (remote.draft || !remote.immutable) throw Error('Require a published immutable GitHub release');
  if (!dir && remote.prerelease) {
    ghRelease('edit', name, '--prerelease=false', '--latest=false');
    remote = inspect(name);
    verify(remote);
    if (remote.prerelease || remote.draft || !remote.immutable) throw Error('Promotion incomplete');
  }
  console.log(releasePage(product, r.version));
}

async function deliver(
  product: Product,
  channel: Track,
  action: string,
  head: { endpoint: string; sha: string },
  document: Envelope,
) {
  const payload = {
    message:
      'RELEASE-01 ' + action + ' ' + product + ' ' + channel + ' revision ' + JSON.parse(document.payload).revision,
    branch: 'main',
    sha: head.sha,
    content: Buffer.from(JSON.stringify(document) + '\n').toString('base64'),
  };
  try {
    execFileSync('gh', ['api', '--method', 'PUT', head.endpoint, '--input', '-'], {
      input: JSON.stringify(payload),
      stdio: ['pipe', 'ignore', 'pipe'],
      timeout: 60000,
    });
  } catch {
    throw Error('Channel commit failed. Check distribution write access and concurrent publications.');
  }
  for (let tries = 0; tries < 30; tries++) {
    await Bun.sleep(3000);
    const live = await download(product, channel).catch(() => null);
    if (live && same(live, document)) {
      console.log('Verified', product, channel, 'revision', (await verifyIndex(live, product, channel)).revision);
      return;
    }
  }
  throw Error('Committed. Check or rerun delivery at https://github.com/' + repository + '/actions');
}

export async function applications(args: string[]) {
  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: {
      approve: { type: 'boolean' },
      preview: { type: 'boolean' },
      channel: { type: 'string' },
      help: { type: 'boolean' },
    },
  });
  if (values.help) return console.log(applicationUsage);
  const [action, app, directory] = positionals;
  const product = app as Product;
  if (!products.includes(product)) throw Error(applicationUsage);
  const channel = values.channel as Track;
  const stage = action === 'publish';
  if (
    !action ||
    !channels.includes(channel) ||
    (!stage && !['promote', 'renew', 'withdraw'].includes(action)) ||
    positionals.length !== (stage ? 3 : 2) ||
    (stage && channel === 'stable') ||
    (!stage && values.preview) ||
    (action === 'promote' && channel !== 'stable') ||
    !values.approve
  )
    throw Error(applicationUsage);
  const base = await head(product, channel);
  let release = base.prior.release;
  let dir: string | undefined;
  if (stage) {
    if (!directory?.startsWith('/')) throw Error(applicationUsage);
    dir = resolve(directory);
    release = await candidate(product, dir, values.preview === true);
    source(product, release, 'dev');
  } else if (action === 'promote') {
    release = (await current(product, 'beta')).release;
    if (!release) throw Error('No beta to promote');
    if (release.preview) throw Error('Testing previews cannot be promoted. Qualify a new version first.');
    source(product, release, 'main');
  } else if (action === 'withdraw') {
    if (!release) throw Error('Channel is already empty');
    release = null;
  }
  if (release && action !== 'renew' && base.prior.highest && compare(release.version, base.prior.highest) <= 0)
    throw Error('Advance the version beyond ' + base.prior.highest);
  const next = await issue(product, channel, base.prior, release);
  if (release && action !== 'renew') publishAssets(product, release, dir);
  await deliver(product, channel, action, base, next);
}
