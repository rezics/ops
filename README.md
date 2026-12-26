# REZICS server operations

This repository holds the service definitions and operating procedures for the REZICS Debian
hosts. Use [rezics-next](https://github.com/rezics/rezics-next/blob/dev/tools/release/README.md)
for product deployments, schema changes, rollback and product health. Product releases run
independently of this checkout.

| Host | Services | Daily work, UTC |
| --- | --- | --- |
| [A](hosts/a.json) | Outline, PostgreSQL, Redis, Databasus socket proxy | 03:45 application journal |
| [B](hosts/b.json) | Databasus, Stalwart, PostgreSQL 19 for mail, Certbot | 03:00 mail with up to ten minutes of jitter, 03:30 application databases |

## Start here

Install Python 3.11+, Bash and Go Task. Run `task --list` to discover commands and `task check`
for offline validation using example addresses. No operator profile or other checkout is required.

| Operation | Command | Procedure |
| --- | --- | --- |
| Compare deployed files, containers, units, daily jobs and DNS | `task status` | [Host manifests](hosts) |
| Check public mail routing and keys | `task dns` | [Mail DNS](cloudflare/README.md) |
| Verify database and journal backup freshness | `task backup:verify` | [Physical recovery](docs/recovery.md) |
| Inspect the latest offsite mail dump from B | `task mail:verify` | [Mail recovery](docs/mail.md) |
| List recent mail snapshots independently of B | `task mail:list` | [Recovery without B](docs/mail.md#recovery-without-b) |

For a service failure, follow [incident response](docs/incidents.md). Inspections leave the live
services in place. Apply server changes only with explicit authorization.

## Operator inputs

Keep the private operator directory outside the checkout. It defaults to `../.secrets`. Set
`REZICS_SECRETS` to its absolute path if this checkout lives elsewhere. Keep the directory owner-only.
Never commit rendered files, passwords, operator identities, recovery data or private DNS inputs.

| Relative path under the private root | Purpose |
| --- | --- |
| `secret.json`, `server/{a,b}/operator-ed25519` | SSH targets and existing operator identities |
| `releases/production/services/network.json` | Private IPv4 addresses keyed by a and b |
| `releases/production/services/mail.json` | Expected domain, mail hostname and address |
| `releases/production/services/forwarding.json` | Private address reference for operator review |
| `stalwart-dkim.json` | Selectors used by the mail DNS check. Keep private key material local |
| `secret.json` and `stalwart.json` | Object storage access and independent Restic password |

## Service checks

Use OpenSSH with trusted host keys, dig and the private operator profile. Start with `task status`.
This compares file hashes and checks running containers, units, the daily service results within
26 hours and mail DNS. It does not check message delivery, a complete database restore or the
contents of individual backups. Use [mail recovery](docs/mail.md) for the offsite checks and
[mail DNS](cloudflare/README.md) for mail routing.

## Review a change

Each entry in the host manifests maps a destination to the source, ownership and mode. The Stalwart
binary has a version and checksum only. Review edits against the live files before a deployment.
Render under a private parent on the operator machine using a new absolute path outside Git.

```sh
./scripts/fleet render a "$NEW_A_DIRECTORY"
./scripts/fleet render b "$NEW_B_DIRECTORY"
```

This writes local files only. Inspect the changes privately. Preserve the existing environment files,
volumes, database roles and runtime credentials. For an authorized deployment, install only reviewed
files at the listed paths with the manifest ownership and modes. Retain the previous version until the
service checks pass. Reload systemd after unit changes. Check service health and rerun `task status`.
Do not run server scripts directly from a workstation.

## Outline, Databasus and snapshots

A and B have separate Compose projects at `/opt/rezics/compose.yml`. Keep the Outline environment,
database, attachments and object storage credentials with their recovery material. Keep Databasus
control data and its encryption material together. Review backup history and restore results inside
Databasus before any host move. The socket proxy on A routes to B over the private link.
The application databases on B are separate from the mail cluster. The application listener and
single journal writer run on A. Preserve both stores and the independent erasure journal.

The two `rezics-next-snapshot` timers store distinct local recovery sets in
`/var/backups/rezics-next`. Verify the selected directory with `sha256sum -c checksums`.
The A job captures the erasure journal. The B job captures the application databases. Preserve
journal continuity across restores. Follow the [physical recovery guide](docs/recovery.md)
for PostgreSQL point-in-time and offsite journal recovery.
