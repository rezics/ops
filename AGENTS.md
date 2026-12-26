# REZICS server operations

Maintain the Debian hosts, shared network, Stalwart, Outline, Databasus, scheduled backups and
physical recovery here. Start with [the operations guide](README.md) and `task --list`.
For product releases, migrations, rollback or application recovery rules follow
[rezics-next](https://github.com/rezics/rezics-next/blob/dev/AGENTS.md).

Use English for code, documentation and commits. This repository is public. Keep credentials,
private addresses, operator profiles, generated files, incident evidence and recovered data outside
Git. Redact logs and user data. Review the host manifests on both hosts for shared changes.
Use the Cloudflare CLI for Cloudflare changes.

Run `task check` for local changes. Choose the narrowest read-only task for live verification.
Inspection authorizes no activation, mail delivery, DNS changes, credential rotation or restore.
Reconcile emergency changes with the owning definition and procedure before closing an incident.
