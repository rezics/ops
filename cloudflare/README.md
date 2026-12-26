# Mail DNS

Run `task dns` to check the public MX target, SPF presence and a nonempty public key for each DKIM
selector. Run `task status` to compare the A record resolved on both hosts with the private profile.
These queries need no Cloudflare credentials. They do not validate the signing key pair or the
complete SPF and DMARC policies.

For an authorized change use the operator's Cloudflare CLI profile. Confirm the active account,
zone and identity with `cf auth whoami`. Check the selected token's grant or the OAuth scopes
before editing. Inspect the current records first. Keep the mail host DNS-only. Compare MX, SPF, DMARC, active senders and public DKIM
records against the mail server. Use only public TXT values. Preserve other senders and unrelated
tunnel routes. Retain the previous record values privately for rollback. Verify after propagation.
