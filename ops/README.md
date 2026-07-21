# Method Attendance — Production Operations

This directory prepares the EC2 deployment described in `PHASE_07_AWS_EC2_DEPLOYMENT.md`. The files are templates and scripts; adding them does not create AWS resources or change a server.

## Contents

- `env/` — application and root-only backup environment examples;
- `nginx/` — same-origin React/API reverse proxy and security headers;
- `pm2/` — backend process definition;
- `cloudfront/` — HTTPS, cache and origin-protection checklist;
- `systemd/` — daily backup service/timer;
- `scripts/` — release build, deploy, rollback, readiness, backup and restore drill.

## Required host software

- Node.js 22 and npm;
- Nginx and `gettext-base`;
- PM2;
- MongoDB server and MongoDB Database Tools;
- AWS CLI v2 using an EC2 IAM instance role;
- curl, tar and sha256 tooling.

Do not install global AWS access keys on the instance. The instance role should allow only the required S3 backup prefix and monitoring actions.

## Server preparation

Create a non-root application account and the persistent directories:

```text
/var/www/method-attendance/releases
/var/lib/method-attendance/reports
/var/lib/method-attendance/emails
/etc/method-attendance
```

Recommended ownership:

- `/var/www/method-attendance` — deployment user and application group;
- `/var/lib/method-attendance` — application user/group, no public read;
- `/etc/method-attendance/backend.env` — `root:method-attendance`, mode `0640`;
- `/etc/method-attendance/backup.env` — `root:root`, mode `0600`.

The Node process reads only `backend.env`. The privileged MongoDB backup credential exists only in `backup.env` and is used by the root-owned systemd backup job.

After creating the application env, validate that it contains no examples and satisfies the backend production rules:

```bash
/var/www/method-attendance/current/ops/scripts/verify-production-env.sh
```

## Build an artifact

The production builder intentionally packages committed `HEAD`; uncommitted files are excluded.

```bash
ops/scripts/build-release.sh
```

It performs clean installs, backend/frontend builds, all tests and creates:

```text
artifacts/method-attendance-<UTC>-<commit>.tar.gz
artifacts/method-attendance-<UTC>-<commit>.tar.gz.sha256
```

Verify the checksum after transferring the artifact to the EC2 host.

## Deploy a release

On EC2, as the deployment user:

```bash
ops/scripts/deploy-release.sh /absolute/path/to/method-attendance-<release>.tar.gz
```

The script validates the archive, installs production backend dependencies, switches the `current` symlink, reloads PM2 and waits for MongoDB-aware readiness. If PM2/readiness fails and a previous release exists, it restores that release automatically.

It does not modify MongoDB data and does not delete older releases.

## Roll back application code

List and inspect `/var/www/method-attendance/releases`, then pass one exact release id:

```bash
ops/scripts/rollback-release.sh method-attendance-<release-id>
```

This changes application code only. Database restoration is a separate, higher-risk operation.

## Nginx

Create the CloudFront origin header value securely and provide it only for rendering:

```bash
sudo ORIGIN_VERIFY_SECRET='<approved-secret>' \
  /var/www/method-attendance/current/ops/scripts/render-nginx-config.sh
```

The script validates the secret, installs the security snippet/template, runs `nginx -t` and reloads only after validation passes.

## Backup

Copy `env/backup.production.env.example` to `/etc/method-attendance/backup.env`, replace every placeholder and restrict it to root. Install/enable the systemd units only after a manual backup succeeds.

Manual test:

```bash
sudo METHOD_BACKUP_ENV_FILE=/etc/method-attendance/backup.env \
  /var/www/method-attendance/current/ops/scripts/backup-production.sh
```

The script creates a compressed logical dump, SHA-256 checksum, uploads both to the private S3 prefix and synchronises report files. Temporary local data is removed after the command exits.

## Restore drill

Never restore over the production database. The script only accepts target names beginning with `method-attendance-restore-`:

```bash
sudo METHOD_BACKUP_ENV_FILE=/etc/method-attendance/backup.env \
  /var/www/method-attendance/current/ops/scripts/restore-drill.sh \
  --confirm-restore-drill \
  s3://bucket/prefix/database/method-attendance-YYYYMMDDTHHMMSSZ.archive.gz \
  method-attendance-restore-YYYYMMDD
```

It verifies the downloaded checksum before using `mongorestore`. Deleting the isolated restore database is intentionally not automated.

## Go-live gates

- client owns account, card and root MFA;
- technical access is individual and revocable;
- budget/anomaly alerts are active;
- production env and backup env contain no placeholders;
- MongoDB authentication is enabled and port 27017 is closed;
- CloudFront behaviour validation passes;
- manual backup and isolated restore drill pass;
- rollback to a prior application release passes;
- SMTP test uses a controlled recipient and still requires final user confirmation;
- desktop/mobile UAT is signed off.
