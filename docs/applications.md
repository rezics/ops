# Signed application channels

Use [product qualification](https://github.com/rezics/rezics-next/blob/dev/tools/release/applications.md)
first. Run these tasks from ops. Set CANDIDATES to the absolute directory containing the preview
and qualified folders. Use release write access only on the operator host.

## Publish a testing preview

For an explicitly approved development test, keep `qualified` false and use `--preview` during both qualification and publication.
Publish only to beta or nightly. Describe the supported machines, signing status, untested platforms and
known limitations in the public notes. Use a distinct test profile and synthetic data.

```sh
task application -- publish browser "$CANDIDATES"/preview/browser --channel beta --preview --approve
```

The release tool signs the preview designation into both the artifact manifest and the channel,
labels the GitHub prerelease and blocks promotion to stable. Reserve a new version for a qualified build.
Keep platform signing keys outside Git and reuse the preview certificate for subsequent Android test builds.

## Publish and recover

```sh
task application -- publish browser "$CANDIDATES"/qualified/browser --channel beta --approve
task application -- promote browser --channel stable --approve
task application -- withdraw browser --channel stable --approve
task application -- renew browser --channel beta --approve
```

Plan checks the local bytes, version, source ancestry on dev and the live channel head. Publication
requires approval even for nightly. It creates a draft with the installers and a signed `manifest.json`,
compares GitHub sizes and digests, publishes an immutable prerelease, checks the published assets again,
then commits the signed channel to the distribution repository with a file revision precondition.
The workflow delivers the signed file to Cloudflare. The CLI waits for a matching public response.
Promote the current beta to stable only after the source reaches main. Promotion reuses every byte and
removes the GitHub prerelease flag. Withdrawal publishes an empty index and retains the version floor.
It leaves immutable downloads and installed copies intact. Ship any repair with a higher version.

If the draft is incomplete, inspect the draft and complete the exact assets before retrying. A matching
published release can be reused. If the channel commit succeeded but delivery failed, rerun the
[distribution workflow](https://github.com/rezics/releases/actions/workflows/publish.yml) and check status
before advancing that channel again. A repeated identical signed payload is safe. A conflicting revision,
downgrade or expired document is rejected. Renew the signed head before expiry, including empty channels.
Active nightly offers expire after seven days. All other indexes expire after 90 days. The weekly
workflow flags expiring long-lived channels. Renew signs the same release at a new revision.

## Signing and service ownership

Use one Ed25519 key per application. The operator reads owner-only PKCS#8 PEM files named
`<product>.pem` from `REZICS_SIGNING_HOME`, defaulting to the operator directory's
`application-signing/` subdirectory. Use a trusted operator host for production signing. Never put the private keys in Git, GitHub Actions, the
Worker or the app. The pinned public SPKI keys live in [the shared package](https://github.com/rezics/rezics-next/blob/dev/packages/updater/src/keys.json).
Signatures cover the exact UTF-8 payload string. The immutable manifest uses schema `rezics.release.v1`.
Indexes use numeric schema 1 and also bind product, channel, revision, timestamps, version floor and assets.

[The update Worker](https://github.com/rezics/rezics-next/blob/dev/services/updates/src/index.ts) stores one signed document per product and channel
in a Durable Object. Routine delivery requires neither a Cloudflare API token nor a signing key in CI. For another product add its public key, version and platform adapter, source
checks and build command, then use `issue(product, channel, null, null)` from
[app-sign.ts](../release/app-sign.ts) to initialize the three signed empty files in the same distribution change.
Validate all three live indexes before shipping the client.

## Update Worker

Use the reviewed product revision and locked dependencies on a credential-free builder. From
`services/updates`, run `node node_modules/vite/bin/vite.js build`. Record the source revision and
transfer the exact `.cloudflare/output/v1` directory to the operator. Verify its provenance with
the builder. Set OUTPUT to the absolute path of this directory. Run the following from ops.

```sh
task updates -- plan "$OUTPUT"
task updates -- deploy "$OUTPUT" "$DIGEST"
```

Review the plan and set DIGEST to its complete sha256 value before the approved deployment.
The operator copies only the three required files, compares the Worker bindings, domain, storage
and manifest with the pinned configuration, checks the digest and dry-runs the prebuilt deployment.
A digest identifies bytes. The builder must still establish their source. For a compatible rollback
use `task updates -- rollback "$VERSION_ID"` with the known-good version of rezics-updates.
Deployment and rollback check each live signed channel. Neither operation rewinds channel state.
