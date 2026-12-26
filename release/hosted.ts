import { execute, type Operation } from '../../rezics-next/tools/release/engine.ts';
import { profile, repository, run } from '../../rezics-next/tools/release/runtime.ts';
import { target } from '../../rezics-next/tools/release/catalogue.ts';
import { initialize } from '../../rezics-next/tools/release/init.ts';
import { cloudflare } from './cloudflare.ts';

export async function hosted(action: string, args: string[], root: string) {
  if (action === 'init' && !args.length) return initialize(root, 'production', 'rezics.com', 'rezics-production');
  if (
    !['plan', 'deploy', 'rollback', 'status', 'migrate'].includes(action) ||
    args.length !== (action === 'status' ? 0 : action === 'rollback' ? 1 : 2)
  )
    throw Error('Invalid production operation');
  const name = args.length ? target(args[0]!) : undefined;
  const p = profile('production', root, (branch, revision) => {
    if (branch !== 'main') throw Error('Production requires a main build');
    const comparison = run([
      'gh',
      'api',
      'repos/' + repository + '/compare/' + revision + '...main',
      '--jq',
      '.status',
    ]);
    if (comparison !== 'identical' && comparison !== 'ahead') throw Error('Candidate has not landed on main');
  });
  if (p.context !== 'rezics-production') throw Error('Use the verified production Docker context');
  const socket = process.env.REZICS_DOCKER_HOST;
  if (!socket?.startsWith('unix:///')) throw Error('Missing private Docker transport');
  p.dockerHost = socket;
  p.workerZone = p.domain;
  p.invokeCF = cloudflare;
  await execute(p, action as Operation, name, args[1]);
}
