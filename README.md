# commit-and-push

A Claude Code mod that adds a **Commit & push** button above the prompt box.
Click it, and the open session commits and pushes its changes.

To the left of the button are two checkboxes and a **Custom prompt** button. They change the message that the session receives.

## How it works

The button sends a short prompt to the current session. Claude then runs Git.

With both checkboxes on and a custom prompt, the message looks like this:

```text
Commit and push the current changes. This is my explicit approval for one commit operation and one push. Do not ask again.
- Use Conventional Commits.
- Do not add AI attribution, including Co-Authored-By lines.
<your custom prompt>
```

All other rules come from your project and your `CLAUDE.md` or `AGENTS.md`.
To change the prompt, edit [hooks/prompt.ts](hooks/prompt.ts).

After a click, the button shows **Sending...** until the turn starts. More clicks do nothing in that time.

## Checkboxes

Two checkboxes to the left of the button add rules to the prompt:

- **Conventional Commits**: use this format for the commit message.
- **No AI attribution**: do not add AI attribution, including `Co-Authored-By` lines.

Both are on in each new session. A change applies to the current session only.
If you clear a checkbox, the prompt omits that rule. The rules of the project still apply.

## Custom prompt

Use **Custom prompt** to add your own text to each message in this project.

1. Click **Custom prompt**, to the left of the checkboxes.
2. Enter the text.
3. Click **OK** or press Enter to save. Click **Cancel** to keep the old text.

The editor replaces the checkboxes and the **Commit & push** button until you close it.

The text goes on the line after the checkbox rules. To match their style, start each line with `- `.
The mod removes empty lines at the start and end of the text.

An orange dot on the pencil icon shows that the project has a saved text.
To remove the text, clear the field and click **OK**.

The text applies to all sessions of the same repository, including its worktrees. It stays after a restart.
Without a repository, it applies to the session folder.
The mod finds the text by folder path. If you move or rename the folder, enter the text again.
The text is stored on this computer only.

The mod reads the text again on each click. If it cannot read the text, it shows a warning and sends nothing.

## When the button is visible

The button, the checkboxes, and **Custom prompt** appear together at the right edge when the repository has one of these:

- Uncommitted changes, including new files.
- Unpushed commits, if the repository has a remote.

They are hidden while Claude is working.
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

## Update

An update arrives only if `version` in `.claude-plugin/plugin.json` changed. New commits alone are not enough.

### Manual

```shell
claude plugin marketplace update commit-and-push
claude plugin update commit-and-push@commit-and-push
```

Then start a new session. If the machine has no `claude` command, ask Claude in any session to update the plugin.

### Automatic

Auto-update is off by default for marketplaces that Anthropic does not own.
To turn it on, add `autoUpdate` to the marketplace entry in `~/.claude/settings.json`:

```json
{
  "extraKnownMarketplaces": {
    "commit-and-push": {
      "source": {
        "source": "git",
        "url": "https://github.com/Jumas/commit-and-push.git"
      },
      "autoUpdate": true
    }
  }
}
```

- Restart Claude Desktop after you change this setting.
- Claude checks for updates in the background, up to 10 minutes after your first message in a session.
- The new version loads in the next session.
- Git must have access to this private repository without a prompt. Run `gh auth setup-git` if it does not.
- Repeat this on each computer.

## Development

```shell
claude plugin validate .
claude plugin test .
```

| File | Purpose |
| --- | --- |
| `.claude-plugin/plugin.json` | Mod name and version |
| `.claude-plugin/marketplace.json` | Makes this repository installable |
| `hooks/register.tsx` | Draws the button, the checkboxes, and the custom prompt editor |
| `hooks/prompt.ts` | Builds the text sent to the session |
| `hooks/custom-prompt.ts` | Reads and saves the custom prompt of a project |
| `hooks/git.ts` | Checks for changes to commit or push |
| `types/index.d.ts` | Types of the stored state |
| `hooks/register.test.ts` | Tests |

Agent rules are in [AGENTS.md](AGENTS.md).
