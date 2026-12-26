# REZICS production operations

This private repository owns production operations. Use the [operations skill](.agents/skills/rezics-ops/SKILL.md)
and [routing table](docs/production.md) before accessing a service. Use English in code, commits and documentation.
Keep one owner for each operation. Extend the owning command and runbook when a procedure is missing.
Record the cause of emergency drift and reconcile it with the repository before closing an incident.

Keep all secrets, operator identities, origin addresses, private profiles, generated configurations and
recovery sets outside Git. Never print credentials or raw remote logs. Use the Cloudflare CLI for
Cloudflare changes. Use the selected host manifests for service work. Review shared definitions on both hosts.

Run `task check` for local changes. Use `task status` for requested fleet comparisons and
`task release:status` for installed products. Verification never activates services, sends mail, migrates,
restores, rotates credentials or changes DNS. Apply changes only within the operator's authorization.
