# Product rollback

Use `task release:status` and confirm the affected component and last known compatible image.
Run `task release:rollback -- "$COMPONENT"` for that component only. Recheck status, grants and the affected user journey. A code rollback never reverses a database migration.

The operator directory records installed digests, previous artifacts, pending changes and history. Keep
this directory, GHCR digests and the Worker tar files through the rollback window. Deployment reuses the
current approved settings so a rollback cannot restore old credentials or re-enable a disabled gate.
A failed update attempts to restore the previous compatible artifact of that component. A failed first
deploy has no fallback. Repair the input and redeploy the component. An interrupted operation remains
visible through status. Check the actual process, retry or use rollback. Never delete history to clear a fault.

A Vault Sync replacement interrupts sync briefly. Compose drains the previous process before starting
the next writer. The writer checks its database lock and journal before listening. Never use two writers
or run the disaster recovery job during routine updates. After a persistent format change, pause automatic
rollback, deploy compatible readers before new writers, and explicitly verify recovery with retained data.
Change the manifest's format boundary before incompatible writes. The ordinary command refuses a format
transition. Keep configuration compatible with both candidate and fallback. Verify the actual product journey
after activation. Healthy processes alone do not establish user-visible correctness.

### Vault attachment storage

Vault Web and Sync format 2 require encrypted attachment support. A format 1 writer cannot
reconcile erasure receipts for chunks. Never switch back after opening the new store.
The release tool rejects mixed formats and will not upgrade a preview database in place.
Use a fresh Vault database for this preview. Preserve the old version, backup and journal
reference together. Do not discard profiles, pending approvals, local drafts or any user data.

For an empty installation only, close new entry and stop Web and the sole Sync writer.
Fence the old database. Verify the absence of profiles, devices, approvals, sessions, revisions,
uploads and erasure receipts. Archive the inactive Vault records and operator state, keeping
release history and all other products intact. Retain the old database offline. Provision a fresh
database with the same isolated permissions. Preserve the current journal and its installation
identity. Deploy Sync first, check readiness and storage, then deploy Web. Capture a new backup.
For a nonempty installation stop and qualify a separate data transition before switching.
