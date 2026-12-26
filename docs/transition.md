# Platform data transfer

Rehearse on synthetic records. Take and verify [independent backups](recovery.md).
Prepare the new platform database and login using the same isolation as [the database contract](https://github.com/rezics/rezics-next/blob/dev/tools/release/databases.sql). Migrate the
fresh target using the selected Platform candidate. Keep account and vault intact. Stop the Account
and Platform writers, close new entry, and set database connection limits on kernel and platform to
zero. Confirm no clients remain. Run [transfer-platform.sh](../recovery/application/transfer-platform.sh) inside the database container as its local
administrator. It accepts only an unpopulated target, a bootstrapped pre-Main installation and the
known schema. It compares all transferred fields before committing and preserves sequence positions.
Bind Account, Platform and governor jobs to the new database. Restore its application connection limit.
Keep the original store fenced. Before any fresh writes, reversing the configuration can return to
the original installation. After writes, preserve current facts and only use Platform-compatible
images. Never switch back to an obsolete authority. Verify bootstrap identity, grants, login, logout,
authorization revocation and admission before reopening.
