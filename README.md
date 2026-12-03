# dff-core-stack-pg

Bun + Elysia 2 + Drizzle (PostgreSQL) core stack, built on **[shared-lib-pg](https://www.npmjs.com/package/shared-lib-pg)** (application, multi-tenant database, request context, Kafka logs, JWT). Utils come from **dff-util** (`CallHbs`, `CallLangText`, `LangCountryCode`, mappers).

Layout: `src/main.ts` starts the `Application`; `src/config.ts` is the only file that reads env; `src/modules.ts` lists the modules; each module in `src/modules/{x}/` has `{x}.module.ts` → `{x}.controller.ts` → `{x}.service.ts` → `{x}.repository.ts` (+ `dto`, `mapper`, `entity`), following shared-lib-pg's `CODING_RULES.md`.

Typical headers: `Authorization: Bearer <jwt>`, `x-tenant-id: <tenant>`, optional `x-branch-id: <branch>` (read by shared-lib-pg's `appPlugin`, logged as `branch_id`, available via `branch_id()` from `shared-lib-pg`, forwarded by `AppHttp`).

Every successful response is a `ResponseType` from `dff-util` and carries `meta`: `{ requestId, timestamp, duration }` (`duration` in milliseconds). `appPlugin` adds it to every response (handlers do not build it); a `meta` value a handler sets itself, such as `requestId` in `query-report`, is kept. `ResponseType` is built only in controllers; services return plain data and throw `AppError(code)` for expected failures, which `appPlugin` turns into `{ data: null, error: code }`.

REST Client request files live under `docs/rest/` (one `.rest` file per module).

---

## Run

```sh
export BASE_NAME=CORE
export CORE_DB_URL='postgresql://postgres:postgres@localhost:5432/public'
export CORE_LOG_MASK_KEYS='email,mobile,tel_code,telCode,phone,password,token,authorization,pic,secret'
echo $CORE_DB_URL
# SMTP / S3: fill app_settings rows (do not put secrets in git)
# integration_smtp, integration_s3_public, integration_s3_private
# Any field left empty there falls back to env("<KEY>") = ${BASE_NAME}_<KEY> (see "Env fallback" below), e.g.:
# export ${BASE_NAME}_MAIL_HOST='smtp.office365.com'
# export ${BASE_NAME}_MAIL_PORT=587
# export ${BASE_NAME}_MAIL_USER='noreply@example.com'
# export ${BASE_NAME}_MAIL_PASS='...'
# export ${BASE_NAME}_S3_ACCESS_KEY='...'
# export ${BASE_NAME}_S3_SECRET_KEY='...'
# export ${BASE_NAME}_S3_REGION='ca-central-1'
# export ${BASE_NAME}_S3_PUBLIC_BUCKET='my-public-bucket'
# export ${BASE_NAME}_S3_PRIVATE_BUCKET='my-private-bucket'
```

```sh
bun install
bun run dev      # watch mode
bun start        # production
bun run typecheck
```

Port: `PORT` (default 4000). Other settings: see `.env.example` and `src/config.ts`.

Health (`:id` is the tenant):

```sh
curl -s http://localhost:4000/health/YOUR_TENANT_ID
```

---

## App settings

CRUD:

- `POST /app-setting-save`
- `POST /app-setting-search`
- `GET /app-setting-entity/:id`
- `GET /app-setting-type/:type` (all active rows of one type, ordered by code)

`id` is always `{type}_{code}` (e.g. `integration_smtp`). Fill `data` JSON; do not hardcode secrets in code.

## App constants

Lookup values (persona, language, order status, ...) stored in `app_constants`. Same shape as app settings, without `is_public`.

- `POST /app-constant-save`
- `POST /app-constant-search` (`filters`: `{"type":"persona"}`, `{"code":"admin"}`)
- `GET /app-constant-entity/:id`
- `GET /app-constant-type/:type` (all active rows of one type, ordered by code)

`id` is always `{type}_{code}` (e.g. `persona_admin`, `active_status_true`); a save with a different `id` returns `INVALID_CONSTANT_ID`. `data` holds the per-language labels, e.g. `{"en-US":"Admin"}`.

| Setting id | Used by |
| --- | --- |
| `integration_smtp` | `POST /mail-send` (nodemailer) |
| `integration_s3_public` | `GET /sss-url?fileName=&type=` |
| `integration_s3_private` | `GET /sss-url?fileName=&private=true&type=` (`type` mandatory; `provider` from tenant/branch headers → kebab-case folders) |
| `branding_company` | Auth emails (`logo_url`, app/company name) |

### SMTP (`integration_smtp` `data`)

Nodemailer uses: `host`, `port`, `username`, `password`, `secure`, `service` (only if `host` is empty), `from_email`, `from_name`. `encryption` of `ssl` (or port `465`) sets `secure`. Stored but unused by the helper: `enabled`, `require_tls`, `reply_to`.

### S3 (`integration_s3_public` / `integration_s3_private` `data`)

`enabled`, `bucket`, `region`, `access_key`, `secret_key`, `endpoint`, `base_url`, `folder`, `expires` (seconds), `acl` (`public-read` vs `private`).

If `bucket` + `access_key` + `secret_key` are set, URLs are AWS SigV4. Otherwise `/sss-url` replies `{ data: null, error: "S3_NOT_CONFIGURED" }` (the Encore-managed `sss-files` buckets no longer exist). Empty `endpoint` / `base_url` is fine: public download falls back to virtual-hosted S3. For AWS Canada: `region` `ca-central-1`, `endpoint` `https://s3.ca-central-1.amazonaws.com`, `base_url` `https://{bucket}.s3.ca-central-1.amazonaws.com`.

### Env fallback (SMTP / S3)

Each field that is missing or empty in the app_settings row is read from env; a value in app_settings always wins. Names below are the keys passed to `env()`, which adds the `BASE_NAME` prefix (`env('MAIL_USER')` reads `${BASE_NAME}_MAIL_USER`).

| Setting key | SMTP env | S3 env (public / private) |
|---|---|---|
| `host` | `MAIL_HOST` | |
| `port` | `MAIL_PORT` | |
| `username` | `MAIL_USER` | |
| `password` | `MAIL_PASS` | |
| `service` | `MAIL_SERVICE` | |
| `secure` | `MAIL_SECURE` (`true`) | |
| `encryption` | `MAIL_ENCRYPTION` | |
| `from_email` | `MAIL_FROM_EMAIL` | |
| `from_name` | `MAIL_FROM_NAME` | |
| `bucket` | | `S3_PUBLIC_BUCKET` / `S3_PRIVATE_BUCKET` |
| `folder` | | `S3_FOLDER` |
| `base_url` | | `S3_BASE_URL` |
| `access_key` | | `S3_ACCESS_KEY` |
| `secret_key` | | `S3_SECRET_KEY` |
| `region` | | `S3_REGION` |
| `endpoint` | | `S3_ENDPOINT` |
| `expires` | | `S3_EXPIRES` |

Only `bucket` is per access level (`S3_PUBLIC_BUCKET` / `S3_PRIVATE_BUCKET`), so a private upload never lands in the public bucket by accident; every other S3 key is shared. `base_url` only affects public download links. A `folder` of exactly `<tenant>` (in app_settings or `S3_FOLDER`) is replaced by the request's `x-tenant-id`. `enabled: false` in the app_settings row still disables S3.

---

## Query load (constants and settings)

`GET /query-load/:id` uses `RequestByIdType` + `RequestQueryType`. `GET /query-list/:id` also uses `SearchType` (`limit`, `skip`, `orderBy`, `searchTerm`, `active`, `filters`). Response is always `ResponseType`. Any other query string (`type`, `persona`, …) is substituted as `{{params.key}}` in the saved SQL. Omit a key to skip that filter. Public query-loads are allowed when session id is `System`.

| Id | Access | Table | Query params |
| --- | --- | --- | --- |
| `CONSTANT_PUBLIC` | public | `app_constants` | `type`, `active` |
| `CONSTANT_PRIVATE` | auth | `app_constants` | `type`, `active` |
| `SETTING_PUBLIC` | public | `app_settings` | `type`, `active` (and `is_public = true`) |
| `SETTING_PRIVATE` | auth | `app_settings` | `type`, `active` (and `is_public = false`) |
| `LANG` | public | `locales` | — |
| `ROLE` | auth | `menu_roles` | — |
| `PROFILE` | auth | `profiles` | `persona`, `active` |

Examples:

```
GET /query-load/CONSTANT_PUBLIC?type=persona&active=true
GET /query-load/CONSTANT_PRIVATE?type=gender&active=true
GET /query-load/SETTING_PUBLIC?type=branding&active=true
GET /query-load/SETTING_PRIVATE?type=integration&active=true
GET /query-load/PROFILE?persona=admin&active=true
GET /query-load/LANG
```

Also: `GET /query-report/:id`, `GET /query-list/:id`. Each is its own module (`query-load`, `query-list`, `query-report`) with tables `query_loads`, `query_lists`, `query_reports`.

---

## Locale

Table `locales`. Save `{ "id": "en-US" }` and `LangCountryCode` fills name, country, dir, locale.

- `POST /locale-save`
- `POST /locale-search`
- `GET /locale-entity/:id`

Seeded locales include `en-US`, `en-CA`, `ar-SA`, `hi-IN`. Any locale known to dff-util can be saved.

---

## Site content

Table `site_contents` (privacy policy, terms, about us, etc.). Content is **Markdown only**: `content` is a `TEXT` column holding the Markdown string (put the title in a `# Heading`). HTML tags are rejected with `INVALID_SITE_CONTENT_MARKDOWN`.

`type` is a free-form string (trimmed and upper-cased, max 64 characters), for example `PRIVACY_POLICIES`, `TERMS_CONDITIONS`, `ABOUT_US`, `DISCLAIMERS`, `RETURNS_REFUNDS_POLICY`, `CONTACT_US`. Each row is unique per `type` + `version` + `lang` (`lang` defaults to `en-US`). Default id is `{TYPE}_{VERSION}_{LANG}`, for example `PRIVACY_POLICIES_1_0_EN_US`.

- `POST /site-content-save`
- `POST /site-content-search` (active only; optional `lang`, `searchTerm`)
- `GET /site-content-entity/:id`
- `GET /site-content-get/:type` (for example `/site-content-get/PRIVACY_POLICIES`) returns the latest active version of that type (versions compared numerically, so `1.10` is newer than `1.9`). `lang` is an optional query param and defaults to `en-US`; if there is no row for the requested `lang`, it falls back to `en-US`. No active row for the type returns `data: null`.

Seeded in migrations `0000` and `core-0000` (`en-US`, version `1.0`).

---

## Translation

Table `translations`: one row per **type + key**. `id` is `{type}_{key}` (e.g. `auth_signIn`). `key` must not contain `.`. `type` is free (user-defined: `app`, `auth`, `setting`, `common`, …). `data` is a language map:

```json
{
  "type": "auth",
  "key": "signIn",
  "data": { "en-US": "Sign in", "hi-IN": "साइन इन" }
}
```

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/translation-save` | Create/update; merges `data` |
| POST | `/translation-search` | Paginated list; optional `type`, `lang`, `searchTerm` |
| GET | `/translation-entity/:id` | One row, e.g. `auth_signIn` |
| POST | `/translation-data` | Matching **entities as stored**; filter `type` and/or `lang` |
| POST | `/translation-lang` | App copy map (no `type` in the response) |
| POST | `/translation-text` | `CallLangText` `{ text, source, target }` |
| POST | `/translation-fill` | Fill missing locales from `source` (default `en-US`) |
| GET | `/translation-map/:lang` | Same merge as `/translation-lang` for one locale |

`/translation-lang` loads `common` first, then other types **overwrite the same key**. Missing locale values fall back to `en-US`:

```json
{
  "en-US": { "signIn": "Sign in", "save": "Save" },
  "hi-IN": { "signIn": "साइन इन", "save": "Save" }
}
```

Pass `{ "lang": "en-US" }` to return only that locale.

---

## Templates and mail

Table `templates`: one row per **name + lang**. Render uses `CallHbs` with `{ data: payload }`. Lookup: id → `{name}_{lang}` → `{name}_en-US`. The rendered template content is treated as **Markdown** and converted to HTML with `marked` before being sent.

| Method | Path |
| --- | --- |
| POST | `/template-save` |
| POST | `/template-search` |
| GET | `/template-entity/:id` |
| POST | `/template-render` `{ templateId, lang?, data }` |
| POST | `/mail-send` `{ templateId, lang?, data, to, subject?, attachments }` |

`attachments` is an array of `{ path, cid?, filename? }`. `path` may be a local file path or an `http(s)://` URL (mapped to nodemailer's `href`). `cid` is optional and lets the attachment be referenced inline in the template via `<img src="cid:...">`.

Seeded templates:

| Use | `templateId` | Row id |
| --- | --- | --- |
| Signup, send-otp, forgot-password | `otp-email` | `otp-email_en-US` |
| Reset password success | `reset-password-success` | `reset-password-success_en-US` |
| OTP SMS (render only) | `otp-sms` | `otp-sms_en-US` |

OTP email: optional `messageAbove` / `messageBelow` (or `smsStartMessage` / `smsEndMessage`); OTP is centered; `logoUrl` from branding when auth sends mail.

```json
{
  "templateId": "otp-email",
  "lang": "en-US",
  "to": "admin@example.com",
  "data": { "otp": "500827", "logoUrl": "https://www.w3.org/Icons/w3c_home.png" },
  "attachments": [{ "path": "https://www.w3.org/Icons/w3c_home.png", "cid": "logo.img" }]
}
```

---

## Auth (and mail)

Mail is sent when `userid` is an email. Mail errors are logged and do not fail the auth call.

| API | Template |
| --- | --- |
| `POST /auth-signup` | `otp-email` |
| `POST /auth-send-otp` | `otp-email` |
| `POST /auth-forgot-password` | `otp-email` |
| `POST /auth-reset-password` | `reset-password-success` |
| `POST /auth-signin` | — |
| `POST /auth-google-signin` | — |
| `POST /auth-verify-otp` | — |
| `POST /auth-verify-account` | — |

Also: `POST /auth-save`, `POST /auth-search`, `GET /auth-entity/:id`.

OTP CRUD: `POST /otp-verification-save`, `POST /otp-verification-search`, `GET /otp-verification-entity/:id` (table `otp_verifications`).

---

## S3 / SSS

`GET /sss-url?fileName=jwt.png&type=Assets` — public (`integration_s3_public`).
`GET /sss-url?fileName=jwt.png&private=true&type=Profile Photos` — private (`integration_s3_private`), key `{folder}/acme-main/profile-photos/jwt-{uuid}.png`. `type` is **mandatory**.

`provider` is not a query param: it is `{tenant}-{branch}` from the `x-tenant-id` / `x-branch-id` headers (`tenant_id()` / `branch_id()` in `utils/app-util`), each defaulting to `admin` — so no headers gives `admin-admin`. It is returned in the response so it can be posted to `/upload-file-save`.

| | Public | Private |
| --- | --- | --- |
| Upload | signed PUT | signed PUT |
| Download | `base_url` or the S3 object URL | signed GET (`expires`) |

Object key: `{folder}/{kebab-provider}/{kebab-type}/{name}-{uuid}{ext}`.

---

## Upload file

Table `upload_files` (`modules/upload-file`). Flow: `GET /sss-url` → PUT bytes to `data.upload` → `POST /upload-file-save` with the public `data.download` as `url` plus the `data.provider` / `data.type` returned by sss.

- `POST /upload-file-save` `{ id?, name, url, status?, type, provider, summary?, errorSummary?, active? }` — `type` and `provider` are **mandatory**; `id` defaults to `{provider}-{type}-{name}-{random}`. `summary` / `errorSummary` are optional free-text columns (`summary` / `error_summary`, nullable).
- `GET /upload-file-entity/:id`
- `POST /upload-file-search` `{ provider?, type?, status?, active?, limit, skip }`
- `POST /upload-file-status` `{ id, status }`
- `POST /upload-file-delete` `{ id }`

## Mapping

Table `mappings` (`modules/mapping`; DDL in `docs/sql/mappings.sql`) — per-`type` rules describing which entity field an uploaded file maps to, and whether it is mandatory.

- `POST /mapping-save` `{ id?, type, entityField, inputField?, isRequired?, compute?, aiSummary?, active? }` — `type` and `entityField` are **mandatory**; `inputField` is optional (nullable); `isRequired` is a flag on `entityField` itself (the mapped output), not on `inputField` — it defaults to `false` and, in `/mapping-entity-data`, is checked against `entityField`'s final resolved value regardless of whether that value came from `inputField`, `compute`, or `aiSummary`; `compute` is an optional text array (e.g. `["UPPER(value)", "TRIM(value)"]`), `aiSummary` is optional text; `id` defaults to `{type}_{entityField}_{inputField or "NA"}`.
- `POST /mapping-batch-save` `{ items: [...] }` — saves (creates or updates) a batch of rows in one call using the same validation as `/mapping-save` for each item; returns the saved rows and `total`.
- `GET /mapping-entity/:id`
- `POST /mapping-search` `{ type?, active?, searchTerm?, limit, skip }`
- `GET /mapping-type/:type` (all active rows of one type, ordered by `entityField`, `inputField`)
- `POST /mapping-entity-data` `{ type, data }` — maps raw `data` (**a single JSON object**) into an entity shape using the active mapping rows for `type`. Each row resolves its value in priority order: (1) `data[inputField]` (trimmed) if present; (2) else its `compute` JS expressions in order (first non-null/undefined result wins, `data` in scope), when the row has any; (3) else `aiSummary` — **not implemented yet**, `EvaluateAiSummary` is a TODO stub that always returns `null` until an AI integration is wired up. The result is written at the dot-path `entityField` (e.g. `variant.height`), building nested objects as needed, and any `entityField` with a dot always yields its top-level container (e.g. `variant: {}`) even when every nested value is empty. Step 1 always resolves the record's own `id` first (via the `entityField: "id"` mapping row, same priority order), falling back to `"unknown"` if it has no value; every error below is prefixed `[id: <resolved id>]`. On success returns `{ data: <mapped entity>, status: "MAPPED_SUCCESSFULLY" }`. On failure always returns `{ data: null, error: "[id: <id or unknown>] <message>" }` (never throws) for: missing/blank `type`, `data` not a JSON object, no active mapping rows for `type`, a `compute` expression that throws, or a required field (`isRequired: true`) with no resolvable value — the error message names the offending field(s).
- `POST /mapping-batch-entity-data` `{ type, items: [...] }` — a **separate API call** defined alongside `/mapping-entity-data` in `modules/mapping/mapping-entity.api.ts`/`.service.ts`, mapping several items of the same `type` in one call and reusing the same per-row resolution rules (`inputField` → `compute` → `aiSummary`) and `id`-first resolution (the shared `MapOne`/`LoadRows` helpers). **Request-level** failures throw once for the whole request and return `{ data: null, error: "[id: unknown or <first plain-object item's id>] <message>" }`: missing/blank `type`, `items` missing or not a non-empty array, or no active mapping rows for `type`. Otherwise returns `{ data: [{ id, data, error? }, ...], total: <items.length>, status: "MAPPED_SUCCESSFULLY" }` — one result per input item, in the same order. **Per-item** failures never fail the batch — each gets its own isolated `data: null` + `error` (without the `[id: ...]` prefix, since `id` is already a separate field) while every other item still maps normally: an item that isn't a JSON object (`id: "unknown"`, error `"Item must be a JSON object"`), a `compute` expression that throws, or a required field (`isRequired: true`) with no resolvable value.

---

## Authorization

`GET /authorization/:id?roles=ADMIN_ADMIN,SUPER_ADMIN` where `:id` is the persona and `roles` is a comma separated list of menu role ids. `modules/authorization` has its own `AuthorizationService`, which reads `menu_groups`, `menu_links` and `menu_access` directly. Missing or empty `roles` returns `INVALID_ROLES`.

Response `data` is a menu tree sorted by `priority`:
- Active links of the persona with no group (or group `ROOT`) are top-level `type: "link"` items.
- Active groups of the persona that have at least one link are `type: "group"` items, with their links in `children`.
- Each item has `read`, `create`, `update`, `delete`. Permissions of several roles are merged with OR. A link with no access row gets all `false`. When `roles` contains `SUPER_ADMIN` or `TENANT_ADMIN`, every link and group is always all `true`, whatever is stored in `menu_access`.
- A group has `read: true` when any child has a permission, and `create`, `update`, `delete` are `false` (all `true` for the full access roles above).

---

## REST Client requests

One file per module in `docs/rest/` for the VS Code REST Client extension. Set `@hosturl`, `@authToken` and `@xTenantId` at the top of a file, then use "Send Request" above each `###` block.

`docs/rest/address.rest`, `docs/rest/app-constant.rest`, `docs/rest/app-setting.rest`, `docs/rest/auth.rest`, `docs/rest/enquiry.rest`, `docs/rest/health.rest`, `docs/rest/locale.rest`, `docs/rest/mail.rest`, `docs/rest/mapping.rest`, `docs/rest/menu-access.rest`, `docs/rest/menu-group.rest`, `docs/rest/menu-link.rest`, `docs/rest/menu-role.rest`, `docs/rest/otp-verification.rest`, `docs/rest/profile.rest`, `docs/rest/profile-address.rest`, `docs/rest/profile-hash.rest`, `docs/rest/query-list.rest`, `docs/rest/query-load.rest`, `docs/rest/query-report.rest`, `docs/rest/site-content.rest`, `docs/rest/sss.rest`, `docs/rest/template.rest`, `docs/rest/translation.rest`, `docs/rest/upload-file.rest`.
