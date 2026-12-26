# Production recovery

Run `task backup:verify` for a read-only check of local daily checksums, the most recent application
and journal offsite snapshots, scheduled repository checks, base backup and WAL receiver. Run
`task mail:verify` separately. Neither command restores a live database or proves complete recovery.

The database base backup runs at 02:30 UTC on B. Closed WAL is uploaded every fifteen minutes. A uploads the
journal independently every five minutes. The two recovery profiles have distinct passwords and share
storage authorization. Keep recovery-database.json and recovery-journal.json under separate custody.
Do not assume immutable retention or zero loss. Check the actual timeline, receiver progress and
recoverable tail. For Vault verify that a logical dump includes vault_objects and vault_chunks.

For an authorized drill follow [the PostgreSQL and journal procedure](../recovery/application/README.md).
Use a separate destination. Never rewind the journal, discard receipts or attach a second Sync writer.
For a real restore follow [database admission and erasure replay](https://github.com/rezics/rezics-next/blob/dev/docs/development/database-restore.md) before any traffic.
Keep the old stores fenced until authority, credentials, replay and the recovered service have been
verified. Follow [mail recovery](mail.md) for the separate Stalwart service.
