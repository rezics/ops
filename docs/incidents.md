# Server incidents

1. Establish the affected host, service, failure time, active writer and last known good state.
   Compare installed files with the selected [host manifest](../hosts). Use the corresponding
   [read-only check](../README.md#start-here). Keep evidence, logs and user data private.
2. Contain only the affected path within the incident authorization. If journal continuity is
   uncertain, fence Sync before accepting writes. Keep traffic closed while recovery is incomplete.
   For an application failure, follow [product recovery and rollback](https://github.com/rezics/rezics-next/blob/dev/tools/release/README.md#recovery-and-compatibility).
3. For an exposed credential, identify every consumer and fallback. Replace it with scoped access,
   verify the replacement, then revoke the compromised access under the incident decision. Keep
   credentials out of commands, tickets and Git.
4. Use [physical recovery](recovery.md) for database or journal damage and [mail recovery](mail.md)
   for Stalwart. Verify restored data in isolation. Reopen only when all application admission
   conditions are satisfied. Verify both service health and the affected user journey.
5. Record the cause, impact, actions, outstanding risks and owner privately. Reconcile emergency
   changes with host manifests. Publish safe corrections to the reusable procedure and verify drift.
