---
name: rezics-ops
description: Use for REZICS production inspections, releases, application channels, schema changes, DNS, mail, backups, recovery, credentials and incidents.
---

# REZICS production

Read [AGENTS.md](../../../AGENTS.md) and [production ownership](../../../docs/production.md).
Run `task --list` from the private ops checkout. Choose the narrowest operation in the routing table.
Confirm the environment and affected service before using a live profile. Keep candidate selection
and approval separate. A request to inspect or plan authorizes no changes.

For deployment, follow [the release procedure](../../../docs/deployment.md). For an interruption,
start with [incident response](../../../docs/incidents.md). Report the selected revision, action,
observed health and unresolved conditions without credentials or raw service output. Capture missing
knowledge in the owning runbook and reusable command before closing the task.
