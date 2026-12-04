# KELO Desktop Agent (private pilot)
Uses unmodified official MeshCentral 1.3.2 + its enrolled MeshAgent. Apache-2.0 upstream. No public agent download: use the installer generated for your own authenticated device group.
- https://github.com/Ylianst/MeshCentral
- https://github.com/Ylianst/MeshAgent
- https://docs.meshcentral.com/install/container/

## Bootstrap on the owner's machine or private server
1. Install Docker/Compose if not present. In this directory create private-data and copy config.example.json to private-data/config.json. Keep this folder and backups private.
2. Default binding is loopback, HTTPS port 443. Run docker compose up -d. Check docker compose logs -f meshcentral for startup errors. Do not expose the initial account creation page to the Internet. Create the first admin locally; enable MFA. Confirm account registration and guest device sharing are disabled. If first account creation is unavailable, temporarily enable newAccounts ONLY on loopback, create admin, set false again and restart.
3. Before enrolling devices for cross-network access, configure a stable private-network hostname, valid trusted HTTPS certificate, and private routing reachable from both PC and phone (for example an existing VPN). Update settings.cert and KELO_MESH_BIND as appropriate; never bind publicly during bootstrap. Verify trust and network routing before generating the installer. Do not ignore TLS warnings. Back up certificates and database; do not deploy to ephemeral filesystem.
4. Create a private device group. Require desktop, terminal and file consent, notification and privacy bar. Verify denied/time-out requests fail closed; do not enable auto-accept. Use least-privilege operator rights, enable terminal only for explicitly authorized operators, MFA, review events. Download the official Windows MeshAgent from Add Agent for that group. Install only with the device owner's consent. No hidden install or UAC bypass. Review the service privilege level during installation.
5. In KELO > Mi computadora > Agente nativo, enter the trusted HTTPS address and optionally the device nickname. KELO opens the authenticated MeshCentral portal. Separate login is intentional for now; KELO does not receive or transmit MeshCentral credentials. Full native screen/keyboard, files and terminal are provided by MeshCentral subject to its permissions, OS policies and consent.
6. Validate from the owner's Windows and phone: reject prompts, accept desktop, file transfer, stop session, revoke user/device access, uninstall agent. Test terminal separately with explicit permission. Never use an unverified device or public enrollment link.
7. Rollback: revoke/uninstall the MeshAgent using the official UI, stop Compose (without -v), clear the KELO saved address. Preserve private data and audit logs.

## Status
Deployment package and KELO launch integration only; no server has been provisioned and no agent has been enrolled. No SSO, P2P guarantee or remote Windows test yet. The current KELO Remote remains available unchanged. No paid hosting provisioned. Free Render lacks persistent disk; do not put server identity on ephemeral storage.

## Windows without Docker
Use the official Windows server installation guide https://docs.meshcentral.com/install/windows/ or the isolated Docker configuration above. Start with LAN/private testing, not public exposure. The official installer can change firewall rules; review them before installation. Use supported current security-patched releases, create an authenticated device group, disable public registrations and require consent before enrolling MeshAgent. The phone may use a private VPN for cross-network access once routing and TLS are verified. Do not confuse the MeshCentral server installer with the enrolled MeshAgent executable.

## KELO local Windows starter
Download the ZIP from the native-agent panel after Pages publication. Requires Node.js >=22.12, runs the pinned upstream npm package in the foreground, persists config under LOCALAPPDATA, and binds only to 127.0.0.1:8443. It never opens firewall ports or installs MeshAgent. Follow LEEME.txt. This is a local bootstrap, not yet an iPhone-accessible server.
