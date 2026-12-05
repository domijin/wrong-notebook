# Access — `<app-host>` (OCI A1, Ubuntu)

Proven non-interactive path for wrong-notebook ops from a laptop. The real
host names, users, addresses and ports live in `deploy/HOSTS.local.md`
(git-ignored); this file keeps the procedure with placeholders.

Since late November 2026 the app runs on an Oracle Cloud Always Free A1 VM
(see `deploy/oci/README.md`). The earlier host, a WSL distro on a Windows
machine, no longer runs wrong-notebook; its notes are kept at the end.

| Placeholder | Meaning |
| --- | --- |
| `<ssh-user>` | the SSH account on the VM (`ubuntu` on Canonical images) |
| `<app-host>` | the VM's public IP or an `~/.ssh/config` alias for it |
| `<public-host>` | the public HTTPS name the Cloudflare Tunnel serves |

## SSH access

```bash
ssh <ssh-user>@<app-host> 'whoami; uname -m'
# <ssh-user>
# aarch64
```

- **Network:** the VM is reached over its public IP on port 22. It is not on the tailnet.
- **Auth:** key only (no password prompt). `~/.ssh/config` can alias the address.
- **Default shell:** bash. Run with `bash -lc` only when you need the login environment; for one-liners use plain `ssh … 'cmd'`.
- **Architecture:** arm64. Build the image on the VM (`deploy/remote-rebuild.sh`); an amd64 image from a laptop will not run.

## Public access

The app is published only through the Cloudflare Tunnel in `docker-compose.yml`
(`COMPOSE_PROFILES=tunnel`, credentials in `CLOUDFLARED_DIR` outside the deploy
folder). Compose binds the app to `127.0.0.1`, so nothing listens publicly.
`NEXTAUTH_URL` is `https://<public-host>` and `AUTH_CLIENT_IP_HEADER=CF-Connecting-IP`.
See "Public access (Cloudflare Tunnel)" in `deploy/README.md`.

Only one machine may run a given tunnel's credentials. A second copy joins the
same tunnel as another connector, and Cloudflare can send it traffic.

## Quoting / repeat-pattern reminders

- Avoid inline `ssh … 'bash -lc "…"'` with embedded quotes / `$()`. The triple nesting (local zsh → remote sh → bash) mangles them.
- Prefer **feeding a script on stdin** (`ssh host bash -l -s <<'EOF'`) or scp a script, then `ssh … 'bash /path/to/script.sh'`.
- If a long literal prefix trips a repeat-pattern gate, wrap the varying part in a tiny helper script on the host.

## Other services on this host

Other containers already run on the host. Before picking a port, check them
and the loopback listeners instead of relying on a recorded list:

```bash
ssh <ssh-user>@<app-host> 'docker ps --format "table {{.Names}}\t{{.Ports}}"; ss -lnt'
```

`deploy/probe-port.sh` picks the first free loopback port in 3000–3010.

## Former host: WSL distro (retired 2026-12)

The app ran here until the move to OCI. Its containers, tunnel credentials and
backup key were removed from that host; keep these notes only for a rebuild on WSL.

- Tailscale lives on the **Windows host**, not in WSL. `tailscale serve` on the WSL side reaches the host via the Windows host's Tailscale address.
- WSL2 distros are per-Windows-user; a SYSTEM boot task cannot start them. Autostart needs a task that runs at the Windows user's logon.
- Don't bind the app to `0.0.0.0`; bind to `127.0.0.1` (the compose default) and let the host's `tailscale serve` do the rest.
- Stopped a service and it didn't come back? A WSL distro is logon-gated: check that the Windows user is logged in first.
