# Deploying Welcome Craft

```
Visitor ─HTTPS─> Cloudflare ─tunnel─> web (nginx: React build, /uploads) ─> api (Node) ─> MongoDB (Atlas, or on this server)
```

Three containers, run by `deploy/compose.yml`:
- **tunnel:** `cloudflared`. It connects out to Cloudflare, so the server opens no web ports.
- **web:** nginx. It serves the React build and the uploaded images, and passes `/api`, `/sitemap.xml` and `/health` to the API. It also adds per-visitor rate limits and security headers, and blocks `/api/admin/init` from the web.
- **api:** the Express server, running as a non-root user on a read-only filesystem. Uploads go to the `wcraft_uploads` volume.
- **mongo** (optional, profile `localdb`): MongoDB on this server, for when you don't use Atlas. Only the API can reach it, over a network with no internet access. Its data is in the `wcraft_mongo-data` volume.

## One-time setup (Ubuntu VPS)

1. **Install Docker's tools:** `sudo apt install docker-compose-v2 docker-buildx`.
2. **Block the cloud metadata service for containers** (DNS to it stays allowed, since it's also Oracle Cloud's resolver):
   ```
   sudo install -m 755 deploy/vps/wcraft-docker-fw.sh /usr/local/sbin/
   sudo cp deploy/vps/wcraft-docker-fw.service /etc/systemd/system/
   sudo systemctl daemon-reload && sudo systemctl enable --now wcraft-docker-fw
   ```
3. **Create the folders and get the code:**
   ```
   sudo mkdir -p /srv/wcraft && sudo chown "$USER": /srv/wcraft
   mkdir -m 700 /srv/wcraft/secrets /srv/wcraft/backups
   git clone https://github.com/Ayush3Shrestha/wcraft-super.git /srv/wcraft/app
   ```
4. **Write the settings files.** Give each file mode `600`.
   - **`/srv/wcraft/secrets/backend.env`:** start from `backend/.env.example` and set:
     - `mongo_uri`
     - `JWT_SECRET` (use `openssl rand -base64 48`) and `JWT_EXPIRES_IN=8h`
     - `SMTP_*` and `ADMIN_EMAIL`
     - `ADMIN_USERNAME` and `ADMIN_PASSWORD`
     - `SITE_URL=https://<domain>`, `CORS_ORIGINS=https://www.<domain>` and `SHOP_URL`
     - the `WHATSAPP_*` settings

     `NODE_ENV`, `PORT` and `TRUST_PROXY` are fixed in `compose.yml`, so leave them out.
   - **`/srv/wcraft/secrets/tunnel.env`:** `TUNNEL_TOKEN=<token>`. Get the token from Cloudflare Zero Trust → Networks → Tunnels → Create tunnel → Docker. Then add public hostnames `<domain>` and `www.<domain>`, both with service `http://web:8080`.
   - **`/srv/wcraft/app/deploy/frontend.env`:** copy `deploy/frontend.env.example` and fill it in. It holds public values only.
   - **MongoDB on this server instead of Atlas:**
     - Put `COMPOSE_PROFILES=localdb` in `/srv/wcraft/app/deploy/.env`.
     - Write `/srv/wcraft/secrets/mongo.env` from `deploy/mongo.env.example`, with passwords from `openssl rand -hex 24`.
     - In `backend.env`, set `mongo_uri=mongodb://wcraft:<MONGO_APP_PASSWORD>@mongo:27017/Welcome_Craft?authSource=Welcome_Craft`.
5. **Start the stack:** `cd /srv/wcraft/app && docker compose -f deploy/compose.yml up -d --build`.
   - The first start seeds the uploads volume with the images that are committed in `backend/uploads`.
6. **Create the first admin.** This works only from inside the server. On an empty database, also add the four product categories: `docker compose -f deploy/compose.yml exec api node initializeCategories.js`.
   ```
   docker compose -f deploy/compose.yml exec api node -e "fetch('http://127.0.0.1:8081/api/admin/init',{method:'POST',headers:{'X-Requested-With':'XMLHttpRequest'}}).then(r=>r.text()).then(console.log)"
   ```
   Log in at `https://<domain>/admin` and change the password. Then delete `ADMIN_PASSWORD` from `backend.env` and run `docker compose -f deploy/compose.yml up -d`.
7. **Turn on nightly backups:**
   ```
   sudo cp deploy/vps/wcraft-backup.{service,timer} /etc/systemd/system/
   sudo systemctl daemon-reload && sudo systemctl enable --now wcraft-backup.timer
   ```
   Copy `/srv/wcraft/backups` somewhere off the server as well.

## Cloudflare settings

- **DNS:** keep only the records the tunnel created. Don't add an A record for the server's IP.
- **SSL/TLS:**
  - Always Use HTTPS: on
  - Minimum TLS version: 1.2
  - HSTS: on (6 months) once the site works
- **Security:**
  - Rate limiting rule: URI path equals `/api/admin/login`, 5 requests per 10 seconds per IP, action Block.
  - Optional: a Zero Trust Access policy on `<domain>/admin*`.

## Everyday commands

All commands run from `/srv/wcraft/app`:

| Task | Command |
|---|---|
| Update to the latest code | `git pull --ff-only && docker compose -f deploy/compose.yml up -d --build --pull always` |
| Status | `docker compose -f deploy/compose.yml ps` |
| Logs | `docker compose -f deploy/compose.yml logs -f api` |
| Restart the API | `docker compose -f deploy/compose.yml restart api` |
| Back up now | `sudo systemctl start wcraft-backup && ls -lh /srv/wcraft/backups` |

To restore the database from a backup, Atlas:

```
docker run --rm -i --env-file /srv/wcraft/secrets/backend.env mongo:8 sh -c 'mongorestore --uri "$mongo_uri" --archive --gzip --drop' < /srv/wcraft/backups/db-YYYY-MM-DD.archive.gz
```

MongoDB on this server:

```
docker exec -i wcraft-mongo-1 sh -c 'mongorestore --uri "mongodb://$MONGO_INITDB_ROOT_USERNAME:$MONGO_INITDB_ROOT_PASSWORD@localhost:27017/?authSource=admin" --archive --gzip --drop' < /srv/wcraft/backups/db-YYYY-MM-DD.archive.gz
```

Rebuild monthly, even without code changes, to pick up security patches in the base images.

**Note:** values in `backend.env` are read by Compose, so quotes are fine there. The backup script reads the same file with `docker run --env-file`, which keeps quotes literally. Leave `mongo_uri` unquoted.
