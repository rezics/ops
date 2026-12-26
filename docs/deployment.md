# Hosted product deployment

Use the operator account described in [production ownership](production.md). Install the pinned
dependencies with `bun install --frozen-lockfile --ignore-scripts`. Provide GitHub CLI read access
to product builds, GHCR authentication, Docker with Compose supporting raw env files, Node, Bun,
GNU tar and SSH with verified host keys. Keep the checked-out product history available locally.

## Release one component

Build and rehearse the candidate in [rezics-next](https://github.com/rezics/rezics-next/blob/dev/tools/release/README.md).
Keep the successful main run ID, attempt, source, digest and exposure decision. Select one of
account-api, account-web, platform, vault-sync, vault-web, main-api, main-worker and main-web.
Set COMPONENT and RUN_ID from the reviewed candidate. Run the following from ops.

```sh
task release:status
task release:plan -- "$COMPONENT" "$RUN_ID"
```

Compare the returned digest, revision, configuration reference, prerequisites and unchanged products.
A rerun can replace the selected artifact. Review any changed attempt again. Planning verifies the
image contract and dependencies or dry-runs the prebuilt Worker. It never activates the candidate.

For a schema change, first verify [recovery](recovery.md), the restore rehearsal and compatibility
with installed readers and writers. Run `task database:migrate -- "$COMPONENT" "$RUN_ID"` only for
the approved image. Account API advances Platform and Auth, Platform advances its store, Main API
and Main worker advance Kernel. Migration never deploys a component. Use the same build to activate.
The migration command must not be used on a fenced database.

```sh
task release:deploy -- "$COMPONENT" "$RUN_ID"
task release:status
```

Record the installed revision, digest, configuration and a focused real user journey. Verify unaffected
products and the existing grants and exposure rules. Check [rollback](rollback.md) before activation
and follow [incidents](incidents.md) for any pending transition. Do not discard release history.

## Profile and services

Keep the existing `releases/production` profile in the private root. The operator serializes work with
its release lock. The launcher opens a temporary owner-only SSH socket to Docker on A, probes it and
closes it on exit. It never needs a permanent local Docker context. The configuration identifies the
production context as `rezics-production` and the domain as `rezics.com`. Workers use the approved
account and token from the private root. Update configRevision with any binding or settings change.
Keep installed.json, history.jsonl, the catalogue projections and Worker archives under operator custody.

Use `task release:init` **only for an empty new environment**. It creates the profile once and writes
no provider credentials. Configure the mail provider, Turnstile, issuer, clients, routes, database
connections and private journal before activation. Keep Account and Platform separate from Main.
Migrate Account API first. Deploy Account API, its pages, Platform, Sync and Vault Web in dependency
order. Bind one writer to the existing erasure journal. Enabling admission and authorizing individual
accounts are separate decisions. Keep the [product contracts](https://github.com/rezics/rezics-next/blob/dev/services/platform/README.md)
and [Account requirements](https://github.com/rezics/rezics-next/blob/dev/services/auth/production.md) intact.

A hosts the native Account origin on loopback with its port selected by the profile, the private
Platform listener and hosted Vault. Keep session checks private. Account Pages runs on Cloudflare.
B hosts separate account, platform and vault databases on the private application cluster.
The mail database uses a different cluster. Keep pre-transition Kernel and Vault stores fenced.
The [one-time Platform transfer](transition.md) has already been completed on this installation.
Never bootstrap a second governor. Keep real Vault credentials out of the beta pending security review.

## Private account provisioning

For an approved first account use the qualified Account API image, its deployment settings and
migrated stores before opening traffic. In an isolated one-off container run
`bun services/auth/scripts/production.ts provision` with the private input on stdin. Follow the
[Account input contract](https://github.com/rezics/rezics-next/blob/dev/services/auth/production.md#private-provisioning).
Keep the receipt and reuse the same input on retry. Stop the container before starting the listener.
The account receives no grants automatically. Use the current governor's passkey in the Account admin
interface for individual grants. Verify the exact account and resulting receipt.

## Handbook

Dispatch Build handbook on dev in rezics-next. Use the reviewed run ID with
`task handbook -- plan "$RUN_ID"` and then `task handbook -- deploy "$RUN_ID"`. The runner verifies
the workflow and run attempt, uses the pinned project config, performs a dry run, publishes the
uploaded version and compares the live home page, search metadata and sitemap. Search for Inventory
and follow the link to Library. To revert, inspect versions using the Cloudflare CLI, select the
known-good version of rezics-docs and run `task handbook -- rollback "$VERSION_ID"`. Verify live content.
Provisioning and domain changes require separate authorization.
