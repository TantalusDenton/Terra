# Terra Base Sepolia on Google Cloud

This is app packaging for the GCP pilot, not new blockchain infrastructure.
The Site/Vinext Worker build is unchanged. The Node image listens on the Cloud
Run port only when `TERRA_CLOUD_RUN=1`. The indexer stays a loopback sidecar.

- Stage in `peoplewelcome-stage-202611`, `us-west1`, using the authorized
  staging Google Cloud account. Build via Cloud Build, not local Docker.
- Supply a verified Base Sepolia manifest when building the web image
  and ledger images (`TERRA_PUBLIC_MANIFEST_B64`, public information only).
  On the workstation, `TERRA_KEEP_LOCAL_CLIENT=1` keeps the local client manifest
  unchanged during `deploy:base`, and `TERRA_VERIFY_BASE=1` selects the dedicated
  Base Sepolia file during `verify:deployment`. Do not include a local deployment, private
  RPC key, wallet key, or mainnet profile in the web build. Without an input
  manifest the website builds with transactions disabled.
- Use a separate Terra database and login, a stable Secret Manager cursor secret,
  and a private bucket (`TERRA_OBJECT_BUCKET`). Cloud Storage uses create-only
  generation preconditions and read-time content hash checks. The ledger identity
  can create and read objects, but cannot replace or delete them. Keep the local
  filesystem adapter for the desktop profile only.
- Stage a private revision first. Run the public verification
  flow only after all testnet addresses, bytecode and wire-up are confirmed.
- No mainnet deployment is part of this pilot. Blockshares independent rollup
  provisioning is not part of this Cloud Run deployment.

The staging web URL is `https://terra.aivst.org`; Cloudflare's dedicated
`terra-stage-origin` Worker forwards this hostname to the `terra-stage` Cloud
Run service. The ledger consumes Base Sepolia's `safe` head and reports the
indexed block and its finality in responses. This staging profile scales to
zero, so the ledger can catch up after idle periods instead of polling 24/7.
Use `/protocol` and `/api/ledger/communities/terra` to confirm the app and
ledger agree on the chain, governor, and current index health before changing
the domain route.
