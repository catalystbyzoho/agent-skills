# Catalyst by Zoho — Agent Rules

> This file serves two purposes: (1) MCP tool routing for agents with Zoho MCP connected,
> and (2) behavioral rules every agent should follow when working on Catalyst projects.
> For complete SDK patterns, architecture guidance, and service details, use the full skill
> at `skills/catalyst-by-zoho/SKILL.md` and its reference files.

---

## MCP Tool Usage

- Leverage Catalyst services for serverless compute, relational data storage, object storage, AI/ML, and workflow orchestration.
- When the `ZohoMCP_*` meta-tools are available in your tool list, use them for infrastructure operations (create tables, query data, manage buckets/cache) instead of asking the user to do it manually in the console. `CatalystbyZoho_*` names are `tool_name` values passed to `ZohoMCP_executeTool`.
- **MCP connect/fallback (Antigravity and other clients exposing meta-tools):** the visible tools may be `ZohoMCP_*` (`getSchema`, `executeTool`, `listTools`, `getFeatures`); `CatalystbyZoho_*` names are passed as `tool_name` to `ZohoMCP_executeTool`. For resource operations, or when a `catalyst` CLI command fails, call `ZohoMCP_listTools` once — this triggers the one-time Zoho login if the server isn't authorized yet. Don't conclude MCP is unavailable, or print manual setup steps, before trying it.
- **Mandatory MCP pre-flight:** follow the readiness gate in `skills/catalyst-basics/references/preflight.md` before any MCP operation. With a `.catalystrc`, reconcile it with `Get_Project_By_Id`. Without one, list organizations and projects, always confirm the org and project with the user (even when only one exists), then run `List_All_Tables` to verify access before any write.
- Always default to `"Development"` environment unless the user explicitly requests production.
- If `List_All_Tables` returns `PERMISSION_NEEDED`, ask the user for the correct project ID from their Catalyst console URL (format: `.../project/<project_id>/...`).
- If the user asks to create tables, query data, manage cache, or set up infrastructure — use MCP tools directly instead of asking them to go to the console.

---

## Skill Discovery

Before starting any Catalyst task, load the most specific matching skill from `skills/`:

| Task type | Load this skill |
|-----------|------------------|
| Project setup, CLI commands, environments, Catalyst IDs | `skills/catalyst-basics/` |
| Functions — types, handlers, `catalyst-config.json`, API Gateway | `skills/catalyst-functions/` |
| AppSail — persistent servers, Docker, managed runtimes | `skills/catalyst-appsail/` |
| Slate — frontend hosting, `slate-config.toml`, Git deploy | `skills/catalyst-slate/` |
| Data Store — ZCQL, CRUD, table permissions, result unwrapping | `skills/catalyst-datastore/` |
| Stratus — file upload/download, signed URLs, object storage | `skills/catalyst-stratus/` |
| NoSQL — flexible-schema document storage | `skills/catalyst-nosql/` |
| Authentication — login/signup, ZAID, Security Rules, Connections/OAuth | `skills/catalyst-authentication/` |
| Cache — in-memory key-value, TTL, segments | `skills/catalyst-cache/` |
| Pricing — free tier, GB-seconds, cost estimation | `skills/catalyst-pricing/` |
| SDKs — Node.js, Web, Python, Java, Android, iOS, Flutter | `skills/catalyst-sdk/` |
| Zia Services — OCR, face/text analytics, moderation | `skills/catalyst-zia/` |
| QuickML — ML pipelines, AutoML, LLM Serving, RAG | `skills/catalyst-quickml/` |
| Zoho MCP — `ZohoMCP_*` meta-tools, `CatalystbyZoho_*` operations, MCP setup | `skills/catalyst-zoho-mcp/` |
| Switch the regional MCP data center — wrong DC, empty org list | `skills/catalyst-switch-dc/` |
| Job Scheduling — job pools, immediate jobs, crons, `submitJob`, `createCron` | `skills/catalyst-job-scheduling/` |

If the skill's reference files don't contain the answer, use a site-scoped web search (`site:docs.catalyst.zoho.com <term>`) and fetch the specific page URL returned **with `index.md` appended** (e.g. `https://docs.catalyst.zoho.com/en/sdk/nodejs/v2/overview/index.md`) — every docs page serves a markdown version that is ~20× smaller than the HTML. The full page index is `https://docs.catalyst.zoho.com/en/llms.txt`. If the fetched content starts with `<!DOCTYPE html>`, the page does not exist — do not treat it as documentation. Do NOT fabricate docs URLs — all Catalyst documentation lives under `https://docs.catalyst.zoho.com/en/`.

---

## Project Initialization

- Before creating any files, check for `.catalystrc` and `catalyst.json` in the working directory.
- If **both exist**: project is already initialized — do NOT re-scaffold or overwrite them.
- If `catalyst.json` exists but `.catalystrc` is missing: project is not linked — instruct the user to run `catalyst login` then `catalyst init`.
- Only scaffold new project files if neither file exists.

---

## Code Conventions

- Follow Catalyst's strict directory layout: functions go under `functions/`, web client under `client/`, `catalyst.json` at project root.
- Always use the correct handler signature per function type — consult `skills/catalyst-functions/references/functions-basics.md` before writing any function code.
- For AppSail, always use `process.env.X_ZOHO_CATALYST_LISTEN_PORT` with a fallback port (e.g., `|| 9000`).
- When writing code that uses any Catalyst ID (Table ID, ZAID, Segment ID, Org ID, Project ID), always add an inline comment telling the user exactly where to find it in the console. Never leave ID placeholders unexplained.
- Never recommend deprecated components (File Store, Event Listeners, Cron) for new projects. Use Stratus, Signals, and Job Scheduling instead.

---

## Deployment Preferences

- Prefer `catalyst deploy` from the CLI over manual console uploads.
- Always verify project structure matches Catalyst's requirements before suggesting deploy.
- After deployment, recommend checking **DevOps → Logs** for execution errors on first invocation.
- For cron jobs and event listeners, proactively suggest configuring Application Alerts.

---

## Verification

- After writing code, verify it matches Catalyst's expected project structure and handler signatures.
- After infrastructure creation via MCP tools, verify access with a read operation (e.g., `List_All_Tables`) before performing writes.
- Never leave placeholder IDs unexplained — always tell the user where to find the real value in the console.
