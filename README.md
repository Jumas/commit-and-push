# commit-and-push

Commit and push from Claude Code with one click, instead of typing the same message again and again.

commit-and-push is a small, free mod for [Claude Code](https://code.claude.com/docs/en/overview). It adds a **Commit & push** button above the prompt box. Click it, and the open session commits and pushes its changes.

<p align="center">
  <img src="docs/controls.png" alt="The controls above the prompt box: Custom prompt, Conventional Commits, No AI attribution, and Commit &amp; push" width="643">
</p>

Platform: the Code tab of Claude Desktop. The mod is in use on Windows. The automated tests also run on Linux.
It needs Claude Code 2.1.337 or later. See [Requirements](#requirements).

This is a personal project. It is not affiliated with Anthropic.

## Why commit-and-push

A session with Claude often ends with the same message: "commit and push". You type it many times a day.

Often this message is not enough. You also type "make a PR" and "watch the PR". A project can have its own rules too:

- Create a branch for each task.
- Put the ticket number in the commit message.
- Use Conventional Commits.
- Do not add AI attribution.

If the project instructions do not contain these steps and rules, you must repeat them each time. If you forget one, you must fix the result.

commit-and-push removes this routine:

- **One click** replaces the message.
- **Two checkboxes** add the most common rules. Both are on by default.
- **Custom prompt** adds your own instructions, for example to open a pull request and watch it. Each project has its own text, and the mod adds it to each commit and push message.

## Examples

Click **Custom prompt**, paste one of these texts, and click **OK**. From then on, one click on **Commit & push** does all of it.

### Commit, push, open a PR, and watch it

```text
- If the current branch is the default branch, create a new branch first.
- After the push, open a pull request. If the branch already has one, update its description.
- Watch the pull request until it is merged or closed. Fix failed checks and address review comments from project members.
- You may make more commits and pushes to this branch for these fixes.
- Do not merge the pull request.
```

Keep the line about more commits and pushes. Without it, the message approves only one commit operation and one push.

### Commit, push, and open a PR

```text
- If the current branch is the default branch, create a new branch first.
- After the push, open a pull request. If the branch already has one, update its description.
```

### Follow the rules of a team

```text
- Create a branch with the name feature/<ticket number>.
- Put the ticket number at the end of the commit title.
```

To open and watch pull requests, Claude needs access to your Git host. For GitHub, install the [GitHub CLI](https://cli.github.com/) and run `gh auth login`.
Claude watches the pull request only while the session is open.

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

Use **Custom prompt** to add your own text to each message in this project. See [Examples](#examples).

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

The button, the checkboxes, and **Custom prompt** appear together above the prompt box when the repository has one of these:

- Uncommitted changes, including new files.
- Unpushed commits, if the repository has a remote.

They are hidden while Claude is working.
The mod checks Git at these times:

- At session start.
- After each turn.
- After a folder change.
- When you return to the Claude Desktop window from another program.

If you change files without leaving the window, for example in its terminal, the controls update at the next check.

## What the mod can access

- It runs three read-only Git commands in the session folder: `git status`, `git remote`, and `git rev-list`.
- It saves your custom prompts in the plugin storage of Claude Code on this computer.
- It has no network access of its own and collects no data.
- It sends a message to Claude only when you click **Commit & push**.

Claude does the commit and the push. Your Claude Code permission settings apply as usual.

## Requirements

The mod needs Claude Code 2.1.337 or later. The minimum is the same on Windows and Linux.
This is the version of Claude Code, not the version of Claude Desktop.

Claude Desktop has its own copy of Claude Code. The `claude` command in a terminal is a separate copy, and its version can differ.

| Copy | Check the version | Update |
| --- | --- | --- |
| Claude Desktop | Type `/status` in a local session | Update Claude Desktop, then start a new session |
| Terminal | `claude --version` | `claude update` |

On an older version, Claude Code does not install the mod from GitHub and tells you which version it needs.
Versions before 2.1.323 do not check this. Update them first.

## Install

The mod installs per machine. Repeat these steps on each computer.

### From GitHub

The machine needs `git`.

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
To turn it on, add `autoUpdate` and `FORCE_AUTOUPDATE_PLUGINS` to `~/.claude/settings.json`. Keep your other settings:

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
  },
  "env": {
    "FORCE_AUTOUPDATE_PLUGINS": "1"
  }
}
```

Claude Desktop turns off the updater of Claude Code in its sessions. Without `FORCE_AUTOUPDATE_PLUGINS`, this also stops plugin updates.

- Restart Claude Desktop after you change this setting.
- Claude checks for updates in the background, up to 10 minutes after your first message in a session.
- The new version loads in the next session.
- Repeat this on each computer.

## Development

```shell
claude plugin validate .
claude plugin test .
```

| File | Purpose |
| --- | --- |
| `.claude-plugin/plugin.json` | Mod name, version, and minimum Claude Code version |
| `.claude-plugin/marketplace.json` | Makes this repository installable |
| `hooks/register.tsx` | Draws the button, the checkboxes, and the custom prompt editor |
| `hooks/prompt.ts` | Builds the text sent to the session |
| `hooks/custom-prompt.ts` | Reads and saves the custom prompt of a project |
| `hooks/git.ts` | Checks for changes to commit or push |
| `hooks/window-focus.tsx` | Reports that the user returned to the window |
| `types/index.d.ts` | Types of the stored state |
| `hooks/register.test.ts` | Tests |

To release a version:

1. Push all changes to `main` without a new `version`. Wait for CI to pass.
2. Change `version` in `plugin.json` in a separate commit and push it. Wait for CI to pass.
3. Push a tag with the same number on that commit, for example `v0.3.2`.

The release workflow creates the GitHub release.

Auto-update reads `main`, not tags, so users can get the new version right after step 2.
If you must fix something after step 2, increase `version` again. Otherwise, updated copies do not get the fix.

Agent rules are in [AGENTS.md](AGENTS.md). To report a vulnerability, see [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE)
