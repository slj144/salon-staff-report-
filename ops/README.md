# Method Attendance — Production Operations

This directory contains the EC2 deployment configuration described in `PHASE_07_AWS_EC2_DEPLOYMENT.md`. The first production server was provisioned on 27 July 2026. The files remain reusable for future releases and disaster recovery.

For the exact current state and ordered continuation plan, start with `../NEXT_STEPS_PRODUCTION_HANDOFF.md`.

## Contents

- `env/` — application and root-only backup environment examples;
- `nginx/` — same-origin React/API reverse proxy and security headers;
- `pm2/` — backend process definition;
- `cloudfront/` — HTTPS, cache and origin-protection checklist;
- `systemd/` — daily backup service/timer;
- `scripts/` — release build, deploy, rollback, readiness, backup and restore drill.

## Current deployment state

- Region: London (`eu-west-2`).
- EC2: Ubuntu 24.04 LTS, `t3.small`, encrypted 30 GiB `gp3`.
- Runtime: Node.js 24.18.0, npm 11.16.0, PM2 7.0.3, AWS CLI v2 and Nginx.
- Database: MongoDB 8.0.28, authenticated and bound to localhost.
- Remote administration: AWS Systems Manager Session Manager and SSH fallback.
- Application: installed under `/var/www/method-attendance` with versioned releases and a `current` symlink.
- Persistent report and email-preview data: `/var/lib/method-attendance`.
- Service: `method-attendance-api` managed by PM2 and configured to start after reboot.
- Origin protection: direct requests are denied unless the CloudFront origin verification header is present.
- Public entry point: `https://d132v9yqr6w7bb.cloudfront.net`.
- Branding: official Method monogram published as browser favicon, Apple
  touch icon and installable application icons.
- CloudFront behaviours: uncached `/api/*`, optimized `/assets/*`, and an
  uncached SPA default behaviour.
- Network origin protection: inbound HTTP is restricted to the AWS-managed
  CloudFront origin-facing prefix list; SSH remains restricted to the approved
  administrator IP.

The first production administrator was created through a protected shell and
login was validated on 28 July 2026. Real SMTP credentials and billing alerts
remain pending. Automated backup and restore testing were explicitly deferred
to a future client phase on 28 July 2026.

### MongoDB kernel compatibility

MongoDB 8.0.28 currently refuses to start on Linux kernels 6.19 and newer. The instance therefore boots the installed AWS kernel `6.17.0-1017-aws`, pinned through GRUB, while `7.0.0-1009-aws` remains installed but is not selected. Revalidate this restriction before changing the boot kernel or upgrading MongoDB.

## Required host software

- Node.js 22 or newer and npm (the first deployment uses Node.js 24.18.0);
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

The script validates the archive, makes the release root traversable by the
Nginx `www-data` user, installs production backend dependencies, switches the
`current` symlink, reloads PM2 and waits for MongoDB-aware readiness. If
PM2/readiness fails and a previous release exists, it restores that release
automatically.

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
- production application env contains no placeholders;
- MongoDB authentication is enabled and port 27017 is closed;
- CloudFront behaviour validation passes;
- rollback to a prior application release passes;
- SMTP test uses a controlled recipient and still requires final user confirmation;
- desktop/mobile UAT is signed off.

Backup remains strongly recommended, but is a documented future phase rather
than a gate for this launch. Until it exists, the client must be informed that
external recovery is unavailable.

## Create the first administrator

After deploying a release and loading `ADMIN_NAME`, `ADMIN_EMAIL` and
`ADMIN_PASSWORD` through a protected administrative shell, run from the backend
directory:

```bash
npm run seed:admin:production
```

The production command executes the compiled seed and does not require `tsx` or
other development dependencies on the host.
