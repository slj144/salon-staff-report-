# CloudFront production configuration

This checklist is applied in the client's AWS account. It contains no account ids or secrets.

## Applied state — 28 July 2026

- Public URL: `https://d132v9yqr6w7bb.cloudfront.net`.
- AWS default TLS certificate; no custom domain in this launch.
- Default root object: `index.html`.
- Viewer HTTP is redirected to HTTPS.
- Custom origin uses HTTP port 80 and the secret `X-Origin-Verify` header.
- `/api/*`: all required HTTP methods, `CachingDisabled`, `AllViewer`.
- `/assets/*`: GET/HEAD/OPTIONS, `CachingOptimized`, no origin request policy.
- Default behaviour: caching disabled and SPA fallback provided by Nginx.
- Included security protections enabled; initial rate limiting set to 300
  requests per IP per five-minute period.
- EC2 inbound port 80 restricted to
  `com.amazonaws.global.cloudfront.origin-facing`.
- Direct HTTP access to the Elastic IP is blocked.
- Frontend, login route, API health and readiness passed after a controlled
  instance reboot.
- Official Method favicon, Apple touch icon, application manifest and
  192/512 icons published and validated through the distribution.

## Distribution

- Origin: EC2 stable public DNS/IP for the initial restricted-origin design, or the approved VPC Origin.
- Viewer protocol policy: Redirect HTTP to HTTPS.
- Allowed TLS: current AWS recommended policy, TLS 1.2 minimum.
- Default root object: `index.html`.
- Compression: enabled.
- IPv6: enabled unless a documented client restriction requires otherwise.
- WAF: optional for the first low-traffic release; reassess after real traffic and cost review.

## Origin protection

- Generate at least 32 random bytes for the origin verification value.
- Add CloudFront custom origin header `X-Origin-Verify` with that value.
- Provide the same value only while rendering Nginx through `render-nginx-config.sh`.
- Never commit or display the value in screenshots/runbooks.
- For a public origin, restrict inbound port 80 to the AWS-managed CloudFront origin-facing prefix list.
- Do not open ports 3000 or 27017.
- Prefer Systems Manager; if SSH is temporarily enabled, restrict it to one approved IP and close it afterwards.

## Behaviours

### `/api/*`

- Allowed methods: GET, HEAD, OPTIONS, PUT, POST, PATCH, DELETE.
- Cache policy: CachingDisabled.
- Origin request policy: forward viewer headers required by CORS/session, all query strings and cookies.
- Do not cache authenticated responses.
- Response headers come from Nginx/Fastify; do not create conflicting duplicate policies.

### `/assets/*`

- Allowed methods: GET, HEAD, OPTIONS.
- Long-lived caching is allowed because Vite filenames contain content hashes.
- Cookies and query strings do not need to be forwarded.

### Default `/*`

- Allowed methods: GET, HEAD, OPTIONS.
- Keep `index.html` uncached or use a very short TTL.
- Do not configure a global 403/404-to-200 rule that could turn API failures into React HTML.
- SPA routes must be handled by the Nginx `try_files` fallback.

## Validation

1. Direct EC2 origin request without `X-Origin-Verify` returns 403.
2. CloudFront `/api/v1/health` returns `{"status":"ok"}`.
3. CloudFront `/api/v1/ready` returns `{"status":"ready"}`.
4. Login response sets `Secure` and `HttpOnly` cookie attributes.
5. A second browser request keeps the authenticated session.
6. API responses show `Cache-Control: no-store` and are not CloudFront cache hits.
7. Versioned assets can be CloudFront cache hits.
8. Deep React routes load after a browser refresh.
9. Direct ports 3000 and 27017 are unreachable externally.

## Future custom domain

When the client buys a domain, request an ACM certificate in `us-east-1`, attach the alternate domain to this distribution, update DNS and then update `FRONTEND_URL`. Keep the default CloudFront address available during the controlled migration and rerun the complete validation list.
