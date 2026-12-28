<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/catalyst-logo-on-dark.png">
    <img src="assets/catalyst-logo-on-light.png" alt="Catalyst by Zoho" width="320">
  </picture>
</p>

<h1 align="center">Agent Skills</h1>

<p align="center">
  <b>Give your coding agent verified <a href="https://catalyst.zoho.com">Catalyst</a> knowledge.</b><br>
  Working code · The right services · One-prompt deploys<br>
  <sub>on the agent-ready, full-stack cloud</sub>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/version-2.2.0-E42527" alt="Version 2.2.0">
  <img src="https://img.shields.io/badge/skills-20-1f1f1f" alt="20 skills">
  <img src="https://img.shields.io/badge/license-Apache%202.0-1f1f1f" alt="Apache 2.0 license">
  <img src="https://img.shields.io/badge/works%20with-Claude%20Code%20·%20Codex%20·%20Cursor%20·%20Copilot%20·%20Antigravity%20·%20Windsurf-1f1f1f" alt="Works with Claude Code, Codex, Cursor, Copilot, Antigravity and Windsurf">
</p>

```bash
npx skills add catalystbyzoho/agent-skills
```

## Skills

`catalyst-by-zoho` routes a Catalyst question to the matching skill.

| Skill | Covers |
|-------|--------|
| `catalyst-functions` | Functions, API Gateway, Security Rules |
| `catalyst-appsail` | AppSail, Docker, managed runtimes |
| `catalyst-slate` | Frontend hosting |
| `catalyst-datastore` | Data Store and ZCQL |
| `catalyst-stratus` | Object storage |
| `catalyst-signals` | Event bus, publishers, webhooks |
| `catalyst-datastreams` | Real-time channels |
| `catalyst-smartbrowz` | Headless browser, PDF, screenshots |
| `catalyst-nosql` | Document storage |
| `catalyst-authentication` | Login, signup, OAuth |
| `catalyst-cache` | In-memory cache |
| `catalyst-pricing` | Pricing and free tier |
| `catalyst-sdk` | Node.js, Web, Python, Java, mobile SDKs |
| `catalyst-zia` | OCR, face, text, and image APIs |
| `catalyst-quickml` | AutoML, LLM Serving, RAG |
| `catalyst-zoho-mcp` | Zoho MCP tools |
| `catalyst-job-scheduling` | Job pools, jobs, crons |
| `catalyst-switch-dc` | Switch the MCP data center |
| `catalyst-basics` | Project setup, CLI, environments |

## Install

A plugin install adds the skills, the session hook, and Catalyst MCP. `npx skills add` installs the skills only.

### Claude Code

```
/plugin marketplace add catalystbyzoho/agent-skills#v2.2.0
/plugin install catalyst-by-zoho@catalyst-by-zoho
```

The plugin starts on IN. Change the data center in plugin settings, or run `/catalyst-by-zoho:switch-dc`. Details: [`claude-code.md`](skills/catalyst-basics/references/setup/claude-code.md).

### Cursor

```bash
git clone --branch v2.2.0 https://github.com/catalystbyzoho/agent-skills.git ~/.cursor/plugins/local/catalyst-by-zoho
```

To update, use the new release tag in the existing checkout.

```bash
git -C ~/.cursor/plugins/local/catalyst-by-zoho fetch --tags
git -C ~/.cursor/plugins/local/catalyst-by-zoho checkout v2.2.0
```

Restart Cursor. The plugin starts on IN. For another data center, add a differently named server and turn `zcatalyst` off. Details: [`cursor.md`](skills/catalyst-basics/references/setup/cursor.md).

### Codex

```bash
codex plugin marketplace add catalystbyzoho/agent-skills --ref v2.2.0
codex plugin add catalyst-by-zoho@catalyst-by-zoho
```

IN is enabled by default. To switch, ask Codex to switch Catalyst MCP to your data center. Details: [`codex.md`](skills/catalyst-basics/references/setup/codex.md).

### GitHub Copilot

```bash
copilot plugin marketplace add catalystbyzoho/agent-skills
copilot plugin install catalyst-by-zoho@catalyst-by-zoho
```

The plugin starts on IN. For another data center, disable `zcatalyst` and add a differently named server. Details: [`github-copilot.md`](skills/catalyst-basics/references/setup/github-copilot.md).

### Antigravity

```bash
git clone --branch v2.2.0 https://github.com/catalystbyzoho/agent-skills.git
cd agent-skills
agy plugin install .
```

Open `/plugin`, turn the plugin on, and enter `DC_DOMAIN` for your data center. Details: [`antigravity.md`](skills/catalyst-basics/references/setup/antigravity.md).

### Windsurf and other tools

Clone the repo and point the tool at `skills/`, or copy `skills/` into the folder that tool reads.

## Data center and MCP

Plugin MCP starts on IN unless the client setup page says otherwise. Switch steps for every client: [`dc-switching.md`](skills/catalyst-zoho-mcp/references/dc-switching.md). A custom Zoho MCP server: [`zoho-mcp.md`](skills/catalyst-zoho-mcp/references/zoho-mcp.md).

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Maintainers releasing plugins should follow [PUBLISHING.md](PUBLISHING.md).

## License

Apache 2.0. See [LICENSE](LICENSE).

## Resources

- [Catalyst Documentation](https://docs.catalyst.zoho.com/en/)
- [Catalyst Pricing](https://catalyst.zoho.com/pricing.html)
- [Catalyst GitHub](https://github.com/catalystbyzoho)
