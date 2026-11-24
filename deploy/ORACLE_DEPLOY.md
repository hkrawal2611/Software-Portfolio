# Oracle Cloud (OCI) Production Deployment Runbook

Deploy the standalone Next.js portfolio behind Caddy on an Ubuntu VM (ARM64 Ampere or AMD64).

---

## 1. Oracle Cloud Ingress & Host Firewall

1. **OCI VCN Security List**:
   In the Oracle Cloud Console (`Networking -> Virtual Cloud Networks -> Security Lists -> Default Security List`), add **Ingress Rules**:
   - Source CIDR: `0.0.0.0/0`, IP Protocol: `TCP`, Destination Port Range: `80` (HTTP)
   - Source CIDR: `0.0.0.0/0`, IP Protocol: `TCP`, Destination Port Range: `443` (HTTPS)

2. **Ubuntu Host `iptables` / `ufw`**:
   Oracle Ubuntu images block ports `80` and `443` locally via default `iptables` rules even when OCI Security Lists allow them. Open them on the host:

   ```bash
   sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 80 -j ACCEPT
   sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 443 -j ACCEPT
   sudo netfilter-persistent save
   ```

   *(If using `ufw` instead of raw `iptables`, run `sudo ufw allow 80/tcp && sudo ufw allow 443/tcp && sudo ufw reload`.)*

---

## 2. Initial Setup & Launch

Ensure Docker Engine and Docker Compose plugin are installed on the Ubuntu host, then clone and boot the stack:

```bash
git clone <your-repo-url> ~/Software-Portfolio
cd ~/Software-Portfolio

# Optional: inject current git SHA into build metadata
export NEXT_PUBLIC_COMMIT_SHA=$(git rev-parse --short HEAD)

docker compose up -d --build
```

Verify container health and the live `/api/health` endpoint locally on the server:

```bash
docker compose ps
curl -s http://127.0.0.1:3000/api/health
```

Expected response includes `"status":"operational"` and HTTP `200`.

---

## 3. Deploying Content or Code Updates

Whenever you push new MDX notes, activity sync commits, or application updates:

```bash
cd ~/Software-Portfolio
git pull --ff-only
export NEXT_PUBLIC_COMMIT_SHA=$(git rev-parse --short HEAD)
docker compose up -d --build
docker image prune -f
```

---

## 4. Enabling Automatic HTTPS (Custom Domain)

1. Point an `A` (and optionally `AAAA`) DNS record for `yourdomain.dev` to your Oracle VM public IP.
2. Edit `Caddyfile`: comment out the `:80` block and uncomment the `yourdomain.dev` block with your real domain name.
3. Reload Caddy with zero downtime:

   ```bash
   docker compose exec caddy caddy reload --config /etc/caddy/Caddyfile
   ```

Caddy automatically provisions and renews Let's Encrypt TLS certificates in the persistent `caddy_data` volume.

