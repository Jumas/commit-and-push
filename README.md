# commit-and-push

A Claude Code mod that adds a **Commit & push** button above the prompt box.
Click it, and the open session commits and pushes its changes.

## How it works

The button sends a prepared prompt to the current session. Claude then runs Git with these rules:

- Follow the commit rules of the project.
- Stay on the current branch.
- Leave out secrets, temporary files, and unrelated changes.
- Push existing unpushed commits if there is nothing new to commit.
- Never force-push or skip hooks.
- Stop and report if there is no repository, no remote, or the push fails.

One click approves one commit operation and one push.
To change these rules, edit [hooks/prompt.ts](hooks/prompt.ts).

## Checkboxes

Two checkboxes to the left of the button add rules to the prompt:

- **Conventional Commits**: use this format for the commit message.
- **No AI attribution**: do not add a `Co-Authored-By` line, footer, or label that names an AI tool.

Both are on in each new session. A change applies to the current session only.
If you clear a checkbox, the prompt omits that rule. The rules of the project still apply.

## When the button is visible

The button appears at the right edge when the repository has one of these:

- Uncommitted changes, including new files.
- Unpushed commits, if the repository has a remote.

The button is hidden while Claude is working.
The mod checks Git at session start, after each turn, and after a folder change.
Changes that you make outside the session appear after the next turn.

## Install

The mod installs per machine. Repeat these steps on each computer.

### From GitHub

This repository is private, so the machine needs Git access to GitHub. Run `gh auth login`, then `gh auth setup-git`.

In Claude Desktop:

1. Click **+** next to the prompt box.
2. Select **Plugins**, then **Add marketplace**.
3. Enter `Jumas/commit-and-push`.
4. Select **Add plugin**.

From a shell with the `claude` CLI:

```shell
claude plugin install commit-and-push --marketplace Jumas/commit-and-push
```

### From a local folder

```shell
claude plugin marketplace add <path to this folder>
claude plugin install commit-and-push@commit-and-push
```

## Development

```shell
claude plugin validate .
claude plugin test .
```

| File | Purpose |
| --- | --- |
| `.claude-plugin/plugin.json` | Mod name and version |
| `.claude-plugin/marketplace.json` | Makes this repository installable |
| `hooks/register.tsx` | Draws the button and the checkboxes |
| `hooks/prompt.ts` | Builds the text sent to the session |
| `hooks/git.ts` | Checks for changes to commit or push |
| `types/index.d.ts` | Types of the stored state |
| `hooks/register.test.ts` | Tests |

Agent rules are in [AGENTS.md](AGENTS.md).
