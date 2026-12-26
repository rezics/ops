import { copyFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import config from '../../rezics-next/apps/handbook/cloudflare.config.ts';
import { repository, run } from '../../rezics-next/tools/release/runtime.ts';
import { activateVersion, cloudflare } from './cloudflare.ts';

export async function handbook([action, id]: string[]) {
  if (action === 'rollback' && id) return activateVersion(config.worker.name, id);
  if (!id || !/^[1-9][0-9]{0,19}$/.test(id) || (action !== 'plan' && action !== 'deploy'))
    throw Error('Expected handbook plan|deploy RUN_ID or rollback VERSION_ID');
  const job = JSON.parse(run(['gh', 'api', 'repos/' + repository + '/actions/runs/' + id]));
  if (
    job.path !== '.github/workflows/handbook-build.yml' ||
    job.head_repository?.full_name !== repository ||
    job.conclusion !== 'success' ||
    job.status !== 'completed' ||
    job.event !== 'workflow_dispatch' ||
    job.head_branch !== 'dev' ||
    !/^[a-f0-9]{40}$/.test(job.head_sha) ||
    !Number.isSafeInteger(job.run_attempt)
  )
    throw Error('Expected a successful handbook build from dev');
  const cwd = process.cwd();
  copyFileSync(
    join(import.meta.dir, '../../rezics-next/apps/handbook/cloudflare.config.ts'),
    join(cwd, 'cloudflare.config.ts'),
  );
  run(['gh', 'run', 'download', id, '--repo', repository, '--name', 'handbook-' + job.run_attempt, '--dir', 'dist']);
  const files = [
    'index.html',
    'pagefind/pagefind-entry.json',
    'sitemap-index.xml',
    '404.html',
    '_redirects',
    'pagefind/pagefind.js',
  ];
  for (const f of files) if (!readFileSync(join('dist', f)).length) throw Error('Missing handbook file ' + f);
  const upload = ['workers', 'versions', 'create', 'dist'];
  cloudflare([...upload, '--dry-run'], cwd);
  console.log('Prepared', config.worker.name, job.head_sha, 'attempt', job.run_attempt);
  if (action === 'plan') return;
  const output = cloudflare([...upload, '--message', job.head_sha], cwd);
  const version = output.match(/Worker Version ID:\s*([0-9a-f-]{36})\b/i)?.[1];
  if (!version) throw Error('Missing uploaded handbook version. Check versions before retrying.');
  activateVersion(config.worker.name, version);
  for (let attempt = 0; attempt < 15; attempt++) {
    const ok = await Promise.all(
      files.slice(0, 3).map(async (file) => {
        const response = await fetch(
          'https://' + config.worker.domains[0] + '/' + (file === 'index.html' ? '' : file),
          { cache: 'no-store', signal: AbortSignal.timeout(15000), redirect: 'error' },
        );
        return response.ok && readFileSync(join('dist', file)).equals(Buffer.from(await response.arrayBuffer()));
      }),
    ).catch(() => []);
    if (ok.length === 3 && ok.every(Boolean)) return console.log('Verified handbook', job.head_sha);
    await Bun.sleep(2000);
  }
  throw Error('Handbook activated but live content differs. Check the deployment before retrying.');
}
