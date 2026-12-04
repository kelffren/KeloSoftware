# KELO Universal Bridge — pilot 1
Uses the existing authenticated computer relay, not a second remote shell. First adapter: opted-in hardware diagnostics. Existing remote desktop, Croc transfer and browser AI remain independent links. MeshCentral/MeshAgent integration PR #56 is independent; no claims of deployment.
## Opt in
On the owner's Windows PC, with the existing computer-agent credential already provisioned, stop the running agent and start the updated scripts/computer-agent.ps1 with the existing -ConfigPath and additional -EnableDiagnostics switch. It prompts locally once; type SI only if you want to share CPU logical count, RAM/disk totals/free and uptime with the authenticated owner. No hostname, usernames, files, IP or process list collected. Revoke by stopping the agent or restarting without the flag. The server discards stale telemetry after 30s and clears it on a poll without diagnostics. No new service or dependency.
## Verify
Run node --test tests/universal-bridge.test.mjs tests/computer-power.test.mjs, then test opt-in, owner view, non-owner denial, revocation and stale state on a real PC. The agent and Render must be updated; do not interpret tests as real Windows proof.
## Next adapters
Native desktop consent, local model inference, owner-selected file operations, bounded application automation, hardware/IoT and distributed compute require separate permission, implementation and tests. Do not accept arbitrary shell commands or automatically execute model output. No new paid services authorized.
