# anyseo

Finds the SEO mistakes of any built site, with or without anyseo in it.

```bash
npx anyseo check                     # the build of this project
npx anyseo check https://acme.com    # a running site
npx anyseo diff https://acme.com     # what this build would lose of the live site
npx anyseo explain /blog/hello       # one address: is it indexable, and why
npx anyseo init                      # set up anyseo in your framework
npx anyseo mcp                       # check, diff and explain, for agents
```

Each problem has a stable code, a sentence and a fix. `check` and `diff` exit with 1 when there are errors, and every command takes `--json`.

[Command line](https://anyseo.dev/docs/v0/core/cli/) · [Every error](https://anyseo.dev/docs/v0/core/errors/) · [Agents](https://anyseo.dev/docs/v0/core/agents/)

MIT
