# Production ownership

Start in the private ops checkout. Run `task --list`. The product repository owns builds, staging,
wire contracts, migration code inside the image, client checks and the development Storybook.
This repository owns all production decisions and commands. Git pushes do not activate products.

| Intent | Entry point | Owner |
| --- | --- | --- |
| Fleet and installed service drift | `task status` | [Host manifests](../hosts) |
| Product health or interrupted rollout | `task release:status` | [Deployment](deployment.md) |
| Plan, deploy or run a schema job | `task release:plan`, `task release:deploy`, `task database:migrate` | [Deployment](deployment.md) |
| Revert one product | `task release:rollback` | [Rollback](rollback.md) |
| Handbook | `task handbook` | [Handbook](deployment.md#handbook) |
| Signed channels and update service | `task application`, `task updates` | [Applications](applications.md) |
| Application recovery | `task backup:verify` | [Recovery](recovery.md) |
| Mail, delivery policy and DNS | `task mail:verify`, `task dns` | [Mail](mail.md), [Cloudflare](../cloudflare/README.md) |
| Incident, emergency drift or credentials | Scope the affected authority first | [Incidents](incidents.md) |

## Operator boundary

Use a trusted Linux operator account with the private root and SSH identities accessible only to
that account. Keep production material off build hosts, staging accounts and CI. Do not forward
the agent or give a product build a live Docker socket. Repository selection is a workflow rule.
The operating system and provider identities enforce access. Anyone who can read the same private
keys can still use them independently. Separate operator accounts are required for isolation.

The release runner requires a clean checkout at the current remote ops main commit before any
change. Local checks, status and planning are read-only and can run during review.

The release runner reads the pinned product library from Git objects at [source.rev](../release/source.rev)
in the sibling product checkout or `REZICS_SOURCE`. It stages only the declared library files,
ignores working tree edits and disables Bun dotenv loading. It uses the installed ops CLI for
Cloudflare. Only that child receives the Cloudflare token. Restrict access to the intended account,
Worker and routes. Keep operator files and restores under owner-only directories outside both repos.
Do not use project-local secrets, generated scripts or unreviewed branches as production entrypoints.

When updating the library, review the change in the product repository, land it on dev, update
the full commit in source.rev and run `task check`. The library revision is independent of the
qualified application revision. A new product build alone never changes the operator code.
