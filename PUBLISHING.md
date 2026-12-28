# Publishing the plugin

Do not submit to any marketplace until Catalyst CLI 2.0.0 is released.

This repository ships one plugin to five ecosystems. Each has its own directory, its own
review, and its own account requirement. This page records the route for each, what is
already done, and what is left for a maintainer to do by hand.

Use the release tag created by `.github/workflows/release.yml` on `main` for marketplace submissions.

## Before any submission

```bash
node tools/gen-mcp.js --check
node tools/sync-manifests.js --check
node tools/gen-skills-manifest.js --check
scripts/check-versions.sh origin/main
claude plugin validate . --profile directory --strict
agy plugin validate .
```

`agy plugin validate .` reports one expected warning. Strict mode fails on it:
`AGENTS.md: never loaded`. The root `AGENTS.md` is this repository's contributor guide, not a
plugin rule; the plugin's rule is `rules/AGENTS.md`, which does load. Warnings do not block the
Antigravity loader — only errors do.

## Claude — Anthropic's directory

Users browse the directory on claude.ai and in Cowork, and a plugin added there reaches Claude
Code through account sync. Submit from the developer portal at `claude.ai/directory/manage`:
choose **Submit new → Plugin bundle**, give `catalystbyzoho/agent-skills` as the repository and
the release tag as the tracked ref, then run the portal's **Validate** step, answer the data
handling question, and submit.

Requirements met in the repo: `.claude-plugin/plugin.json` with `icon`, `privacyPolicyUrl` and
the eight `network.hosts` the MCP server reaches; an Apache-2.0 `LICENSE`; a README that
documents setup. `claude plugin validate . --profile directory --strict` passes.

Requirements a maintainer must supply: a paid claude.ai plan (Pro, Max, Ultra, Team or
Enterprise — free accounts cannot submit), a connected GitHub account with push access to the
repository, and an Owner role if submitting from a Team or Enterprise organization. The first
organization to submit a given repository folder owns the listing permanently, so submit from
the organization that should hold it long term.

Anthropic also runs a safety scan and a policy review that the local validator does not, and
re-checks the bundle on every new version.

## Cursor: Grok Build Marketplace and cursor.directory

Two separate queues, and a plugin may be in both.

Grok Build Marketplace is the right one here, because this is a company shipping a plugin for
its own product. Sign in to a Cursor account, open `cursor.com/marketplace/publish` and submit
the repository link. Review is manual and slow — community reports put it at weeks — with no
confirmation mail and no status page. After a later change, request a re-index rather than
submitting again.

`cursor.directory/plugins/new` is the community directory. It accepts a GitHub repo, lists
within about a day, and Cursor staff point most plugins there.

Requirements met in the repo: `.cursor-plugin/plugin.json` and `.cursor-plugin/marketplace.json`,
a permissive license (Apache-2.0, which the publisher terms allow, unlike GPL/AGPL/LGPL), a
README documenting usage and how to start on IN and add another data-center server, and a
logo committed at a relative path.

Requirements a maintainer must supply: a Cursor account for the form, and a privacy policy and
terms of service linked from the README and from the manifest's `homepage`. Check the form's
**Owner** field — it may file the submission under the individual rather than Zoho; the
manifest's `author.name` already says Catalyst by Zoho, and the form's description should state
that it is a company submission. The plugin must stay free to install; the publisher terms bar
charging for access through the marketplace.

## Codex — the OpenAI plugin directory

Published plugins land in the universal directory shared by ChatGPT and Codex. Package the
plugin as a ZIP, upload it at `developers.openai.com/plugins/deploy/submission`, connect the
remote MCP server and complete its domain-verification challenge, let the automated tool scan
finish, then submit for review with test cases and a walkthrough. Publishing is a separate,
explicit step after approval.

Note the two-speed update model: once published, changes to the MCP server are picked up
automatically, but changes to plugin metadata or skills need a new ZIP.

The repository plugin has eight regional servers. OpenAI allows only one connected MCP
server per plugin. Decide how to serve other regions before building a submission ZIP.
Omit lifecycle hooks and headers, including `X-ZMCP-Client`. Set
`extensions["com.openai"].auth` for each server. Include `interface.supportURL` and keep
`interface.shortDescription` at 30 characters or fewer. The MCP team must complete domain verification.

Requirements a maintainer must supply: an OpenAI organization with completed individual or
business verification, the Apps Management Write permission (organization owners have it), and
control of the MCP server's domain for the verification challenge. Reviewers need a way to sign
in, so include test credentials or an account path in the review information.

Without review, the repo marketplace at `.agents/plugins/marketplace.json` already works:
`codex plugin marketplace add catalystbyzoho/agent-skills --ref <tag>`.

## GitHub Copilot — awesome-copilot

`github/awesome-copilot` already lists version 0.0.1 from `copilot-plugin`. Open a pull request
to update that entry in `plugins/external.json`. Its checks require root `plugin.json` and
`mcp.json` files and commands and hooks under `com.github.copilot/`. This repository lacks
that layout. Check what the other clients load before adding a root manifest.

The repo's own marketplace already works and needs no approval. Verified locally against the
GitHub repository:

```
copilot plugin marketplace add catalystbyzoho/agent-skills
copilot plugin install catalyst-by-zoho@catalyst-by-zoho
```

## Antigravity — the Plugin Marketplace

Official integrations go through a partner intake form linked from the Antigravity marketplace
blog post and the "Extending Antigravity" docs page, not a self-serve portal. Validate the
bundle first, then submit the plugin's details through that form.

Requirements met in the repo: `.antigravity-plugin/plugin.json` with `name`, `displayName`,
`description`, `version`, `logo`, `suggestedPrompts` and `author`; a README for the pre-install
marketplace page; `mcp_config.json`, `hooks.json`, `skills/`, `agents/` and `rules/` at the
plugin root where the loader reads them.

Requirements a maintainer must supply: the partner intake form, submitted as a technology
partner.

Without the marketplace, `agy plugin install <repo>` works from the public repository today.
