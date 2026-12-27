<p align="center">
  <a href="https://anyseo.vercel.app"><img src="https://anyseo.vercel.app/og.png" alt="anyseo. Your routes are typed. Now your SEO is too." width="600" /></a>
</p>

# @anyseo/cli

Find the SEO mistakes of any site, and what a release would lose in search, before you publish. For people, CI and coding agents.

Works on any site, made with anything. Nothing to install or configure:

```bash
npx @anyseo/cli check https://your-site.com
```

```text
error SEO005 /about  The sitemap offers a page that asks not to be indexed.
      Pass its data to .list(), so it leaves the sitemap, or make it indexable.
```

## Before you publish

```bash
npx @anyseo/cli diff https://your-site.com
```

```text
error SEO201 /chairs/oslo  The page is in search today and does not exist any more, so Google will drop it.
      Redirect it (301 or 308) to the page that replaces it, or restore it. If it is gone on purpose, accept it with --allow.
error SEO202 /about  The page is in search today and now asks to leave it.
      {"by":"noindex"}
      Remove the noindex or the robots.txt rule. If it is on purpose, accept it with --allow.
```

It compares the site that is live with your new build, even if you changed framework in between.

## Commands

| | |
| --- | --- |
| `check [folder or url]` | Finds 20 kinds of mistakes in a build or a running site |
| `diff <live> [new]` | What the new version would lose in search |
| `explain <page>` | Whether a page is indexable, and what decides it |
| `init` | Sets up anyseo in your framework. Never overwrites a file |
| `emit --app <file>` | Writes `sitemap.xml` and `robots.txt` into a static build |
| `mcp` | `check`, `diff` and `explain` for agents, over stdio |

Once it is installed in a project, the command is `anyseo`: `anyseo check --strict`.

## In CI

```yaml
- run: npx @anyseo/cli check --strict
- run: npx @anyseo/cli diff https://your-site.com
```

Both exit with 1 when there are errors. Every problem has a stable code and a fix, and every command takes `--json`.

In a terminal, the report groups the pages of each problem: `--all` shows every one. A pipe or CI gets one line per problem and page.

## For agents

```json
{
	"mcpServers": {
		"anyseo": { "command": "npx", "args": ["-y", "@anyseo/cli", "mcp"] }
	}
}
```

[Command line](https://anyseo.vercel.app/docs/v0/core/cli/) · [Every error](https://anyseo.vercel.app/docs/v0/core/errors/) · [Agents](https://anyseo.vercel.app/docs/v0/core/agents/)

MIT
