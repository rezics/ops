import { join } from 'node:path';
import { hosted } from './hosted.ts';
import { applications } from './application.ts';
import { updates } from './updates.ts';
import { handbook } from './handbook.ts';

async function main() {
  const [action, ...args] = process.argv.slice(2);
  if (!action || !process.env.REZICS_OPS || !process.env.REZICS_SECRETS)
    throw Error('Run the operation through the ops Taskfile');
  if (action === 'application') return applications(args);
  if (action === 'updates') return updates(args);
  if (action === 'handbook') return handbook(args);
  return hosted(action, args, join(process.env.REZICS_SECRETS, 'releases/production'));
}

if (import.meta.main)
  main().catch((error) => {
    console.error(error instanceof SyntaxError ? 'Invalid operator configuration' : error.message);
    process.exitCode = 1;
  });
