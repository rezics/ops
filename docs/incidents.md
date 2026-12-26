# Incident response

1. Establish the affected product, time, observed failure, installed version, current authority and
   last known good state. Use the narrow read-only task in [production ownership](production.md).
   Keep evidence private and redact credentials, request bodies and user data.
2. Contain the affected path under the incident authorization. If journal continuity is uncertain,
   fence Sync before accepting writes. For immediate containment pause the affected route at the edge.
   To suspend hosted admissions set VAULT_ACCESS_ENABLED to false in the private Platform environment,
   increment configRevision and redeploy only the current Platform build. Verify denial. Reopening is separate.
3. For credential exposure identify all affected readers, writers, profiles and fallback paths. Scope
   new credentials to the required service, update private material, verify the new binding, then revoke
   compromised access according to the incident decision. Never place keys in a ticket or command line.
4. Use [rollback](rollback.md) for compatible code and [recovery](recovery.md) for damaged state.
   Keep traffic closed until the applicable checks succeed. Verify both health and the affected journey.
5. Record the observed cause, scope, actions, revision, remaining risks and owner. Reconcile emergency
   changes with the manifest and update the reusable command and owning procedure. Recheck live drift.
