# Mail operations and recovery

## Mail on B

Stalwart 1.3.2 uses the local PostgreSQL 19 cluster and the stalwart database. The service
and its PostgreSQL ordering override, launcher, Certbot deploy hook, backup program, service
and timer are under [services/stalwart](../services/stalwart). Preserve server ownership and modes from [the B manifest](../hosts/b.json).
The executable itself is identified by its SHA-256 there. Use a verified matching binary for
recovery. The config file, PostgreSQL authentication, admin hash, TLS private key and backup
credentials stay out of the file mirror. The service reads its admin hash via systemd.
Certbot refreshes the certificate files through the deploy hook, which restarts mail. Do not
run the hook to check status. Keep certificate renewal and the timer enabled.

Use the current Stalwart administration interface for mailbox, alias, forwarding and DKIM changes.
The live database is authoritative. Compare the private forwarding.json with current mailing lists before
using it for recovery. It is a historical reference and has not been reapplied. The private mail.json records
the mail target and mailbox identity. The private root holds stalwart.json and stalwart-dkim.json.
These are sensitive recovery inputs. Never publish a private DKIM record as DNS. See [mail DNS](../cloudflare/README.md) for routing changes.

The persistent timer fires daily at 03:00 UTC with up to ten minutes of jitter. It takes a locked
custom-format pg_dump, checks the table of contents and sends it with configuration, secrets
and TLS material to the mail Restic repository. For a separately authorized extra backup, run
`systemctl start stalwart-backup.service` on B, check its result and run `task mail:verify`.

Run `task mail:verify` from the repository root with SSH access to B. It lists the latest
mail-debian snapshot, checks for the dump, configuration, admin hash, backup settings and TLS key,
and streams the dump through the PostgreSQL catalogue reader on B. The remaining stream is drained
to detect download failures. Exit status 12 indicates a stale daily job during `task status`, 13 a
stale or invalid mail snapshot, and 14 missing recovery files. A complete restore requires a separate
isolated rehearsal.

## Recovery without B

Use Restic 0.18.x on PATH on a trusted recovery machine. Preserve the private directory layout.
The recovery helper reads the existing offsite credentials and password locally. It does not use
SSH or require access to B. With no arguments it lists the newest ten compatible snapshots.
Keep snapshot IDs private. Restore only to a fresh path on protected storage. This includes
credentials and private keys. Never use a live service directory as the restore destination.

```sh
./recovery/mail
./recovery/mail --restore "$SNAPSHOT_ID" "$NEW_PRIVATE_DIRECTORY"
pg_restore --list "$NEW_PRIVATE_DIRECTORY/var/backups/stalwart/stalwart.dump" >/dev/null
```

The restore verifies downloaded files. Before a cutover, use a separate isolated PostgreSQL 19
cluster, recreate the mail role and an empty database with the correct owner, and restore the
dump with pg_restore --exit-on-error. Match the restored configuration to the isolated database.
Keep mail listeners and outbound delivery fenced. Verify mailboxes, forwarding, messages, signatures,
TLS, operator access and backup access before switching traffic. Reissue certificates as needed.
Preserve the previous database and configuration for rollback. A live cutover is a separate decision.
