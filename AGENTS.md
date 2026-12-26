# Working on REZICS operations

Use English in code and documentation. Keep this repository private. Begin with README.md
and the target host manifest. Update shared definitions once and review both hosts.

Keep all secrets, origin addresses, operator profiles, generated configurations and recovery
sets outside Git. Never print credentials or dump raw remote logs. Read only the fields a task
requires. Use the Cloudflare CLI for intentional Cloudflare changes.

Run `task check` for a local review. Use `task status` for a requested live comparison.
Keep server changes, restores, credential changes and DNS changes separate from local checks.
Never activate files, send mail, delete resources or rotate keys as part of verification.
