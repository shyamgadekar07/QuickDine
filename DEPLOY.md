# QuickDine deployment checklist

Use one running application process. Reservation checks are serialized inside that process. Stop the previous release before starting a replacement. Multiple workers or overlapping replicas can overbook.

## Before deployment

1. Use a separate staging MongoDB database. Check existing booking dates are stored as UTC midnight for the intended IST calendar day. Back up existing data and verify a restore. Each owner needs one listing at most.
2. Build from the extracted project root with `docker build -t quickdine:2.1 .`. The build needs internet access to the Node base image and npm registry. It rebuilds the UI and models and runs the isolated API and render suites.
3. Put private settings in your host's secret manager. For the command below, use a private file outside the project containing MONGODB_URI with an explicit database name, JSON_SECRET generated as described in README, and optionally CLOUDINARY_URL. Keep NODE_ENV set to production. Without Cloudinary, keep the images volume and back it up. The application stores local uploads under /app/server/data/images.
4. Run behind an HTTPS proxy on the same host.

```sh
docker run -d --name quickdine --restart unless-stopped \
  --env-file ../quickdine.private -p 127.0.0.1:5000:5000 \
  -v quickdine-data:/app/server/data quickdine:2.1
```

Set TRUST_PROXY=1 only for one trusted proxy that overwrites forwarded client addresses and is the only route to the app. Otherwise the app counts attempts by the direct connection address. Keep the public proxy upload limit slightly above 5 MB. Apply request limits, TLS and access logging there. Exclude passwords, authorization headers and personal data from logs.

## Smoke checks and rollback

- Confirm GET /api/health returns mongo. This checks process liveness. Check GET /api/restaurants for database access.
- Follow README to promote a verified account manually in the database. Check identity and ownership before granting admin access. Public registration never creates admins.
- Create a staging owner and listing with a photo. Approve it, book as a diner, reschedule, cancel, restart, then check history and photo persistence.
- Keep the prior image and backups. To roll back, stop the new container, confirm schema compatibility and launch the previous image with the same volume and configuration. Reconcile any new reservations before a database restore.
- Without Docker, run both npm ci commands in README, npm run build and npm test, then set production variables and run npm start. HOST defaults to loopback. Set HOST=0.0.0.0 only inside an appropriately restricted network.
