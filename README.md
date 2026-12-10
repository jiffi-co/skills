# Jiffi skills

Public skills and plugins from [Jiffi](https://jiffi.co), published as a Claude plugin marketplace.

## Install

In Claude Code:

```
/plugin marketplace add jiffi-co/skills
/plugin install <plugin>@jiffi
```

The plugins below are also listed in Anthropic's plugin directory, where Claude users can install them from Claude without adding this marketplace.

## Plugins

None yet.

## Layout

```
.claude-plugin/marketplace.json          # the marketplace "jiffi": lists every plugin
plugins/<plugin>/.claude-plugin/plugin.json
plugins/<plugin>/skills/<skill>/SKILL.md # plus references/ and scripts/ as the skill needs
plugins/<plugin>/README.md
```

Each skill is a folder with a `SKILL.md`, the same format other agents that support Agent Skills read.

## Contributing (Jiffi)

- Everything here is public. No client names, client code, findings or data, no secrets, and nothing classified Confidential or Restricted. Use public examples, such as open-source repos, for illustrations.
- Skills are built and tested in Jiffi's internal skills repo first. To publish one, copy it here with a pull request.
- One folder per skill, named in kebab case, with a `SKILL.md` whose frontmatter `name` equals the folder name and has a `description`.
- Every plugin needs a `README.md` and a license, and must pass `claude plugin validate --strict --profile directory plugins/<plugin>`. CI runs that, the repo checks in `scripts/check-skills.mjs` and a secret scan of the full history on every pull request.
- Changes go through a pull request with a review.

## Releasing

Merging to `main` publishes to this marketplace. Raise `version` in the plugin's `plugin.json` with every change, so installed copies update, and tag the release with `claude plugin tag --push plugins/<plugin>`.

A new plugin is listed in Anthropic's directory once: an organization Owner submits it at claude.ai/directory/manage (Submit new, then Plugin bundle) and Anthropic reviews it. After that, merges to `main` update the listing.
