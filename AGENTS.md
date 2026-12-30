# commit-and-push Agent Guidelines

## Goal
People type "commit and push" again and again in Claude Code sessions.
This mod adds a **Commit & push** button above the prompt box in Claude Desktop.
One click tells the open session to commit and push its changes.
Two checkboxes and a custom prompt let the user change the message.

The mod must work in Claude Desktop on Windows and on Linux.

## Core Architecture
- **Claude Code mod**: A plugin with one hooks module. It has no build step and no dependencies.
- **Manifest**: `.claude-plugin/plugin.json` holds the name, the version, and the minimum Claude Code version.
- **Marketplace**: `.claude-plugin/marketplace.json` lets Claude install the mod from this repository.
- **Button**: `hooks/register.tsx` draws the button, the checkboxes, and the custom prompt editor. It also submits the prompt.
- **Git check**: `hooks/git.ts` reads whether there is anything to commit or push.
- **Window focus**: `hooks/window-focus.tsx` is an invisible element beside the prompt box. It starts a Git check when the user returns to the window.
- **Custom prompt**: `hooks/custom-prompt.ts` reads and saves the user's text for each project in `$.store`.
- **State**: `types/index.d.ts` declares the values that the mod keeps in `$.state`.
- **Prompt**: `hooks/prompt.ts` builds the text that the session receives.
- **Tests**: `hooks/register.test.ts` runs in the Claude Code test kit.

## Design Rules
- **Read-only Git in the mod**: The mod may only read Git state. The session commits and pushes, so it can apply the rules of each project.
- **Shown only when useful**: Show the controls only if there are uncommitted changes, or unpushed commits and a remote.
- **Empty band when hidden**: Draw nothing in `AbovePrompt` while the controls are hidden. Desktop paints a background around any element there, even an invisible one.
- **Quiet look**: Keep the controls small, dim, and centered.
- **One click, one approval**: A click approves one commit operation and one push in the open session. The prompt MUST say so.
- **No automatic runs**: Never submit the prompt without a click.
- **Hidden while busy**: Do not show the controls during a turn. A queued commit could include unfinished work.
- **Short prompt**: The prompt holds only the request, the approval, the checkbox rules, and the custom prompt. Do not add other rules. Do not name a branch: some projects require a new one.
- **One send at a time**: Ignore clicks until the submitted turn starts. A second click would approve a second commit.
- **Checkboxes**: "Conventional Commits" and "No AI attribution" each add one rule to the prompt. Both MUST be on in each new session.
- **Custom prompt scope**: One text for each repository root. Read it again on each click, because another session can change it.
- **Custom prompt format**: Trim the text and add it on the next line. Do not add an empty line, a bullet, or a heading.
- **Editor replaces the controls**: While the editor is open, hide the button, so that a click cannot send unsaved text.
- **No silent loss**: If the custom prompt cannot be read, do not send the message. Tell the user.

## API Reference
- The mod API changes between Claude Code versions. Do not write API calls from memory.
- Load the `plugin-authoring` skill first. It provides the types and examples for the installed version.

## Workflow and Quality
- **Validation**: Run `claude plugin validate .` and `claude plugin test .` after each code change.
- **CI**: `.github/workflows/ci.yml` runs both checks on Linux and Windows, with the latest and the minimum Claude Code version.
- **Pre-commit**: `.pre-commit-config.yaml` checks the commit message and rejects Cyrillic text and file names. Install it with `pre-commit install -t pre-commit -t commit-msg`. Do not skip it with `--no-verify`.
- **Minimum version**: `engines` in `plugin.json` sets it, and CI reads it from there. If the mod uses a newer API, increase it there and in `README.md`.
- **Visual check**: The tests do not show the layout. Ask the user to check visual changes in Claude Desktop.
- **Version**: Increase `version` in `plugin.json` for each release. Installed copies update by version.
- **Version last**: Auto-update reads `main`, not tags. A new `version` on `main` reaches users before the tag exists. Push all other changes first and wait for CI to pass. Then change `version` in a separate commit. If a fix is necessary after that, increase `version` again.
- **Git Protocol**: Agents MUST NOT stage, commit, or push changes without an explicit user request for EVERY individual commit. Approval for one task does not grant blanket permission for subsequent ones. The agent MUST provide a 'Hard Stop' before any Git operation, explicitly asking: "I am ready to commit/push these changes. Do you approve?" and waiting for a positive response. A click on the **Commit & push** button is that positive response, for one commit operation and one push. There are NO other exceptions.
- **Releases**: A `v*.*.*` tag starts `release.yml`. The tag MUST match `version` in `plugin.json`. Creating or pushing a version tag is a Git operation. It needs the same explicit approval.
- **Git Commits**: Use Conventional Commits (`feat:`, `fix:`, `docs:`, `refactor:`, `chore:`, `style:`, `test:`, `ci:`). No AI attribution in commit messages, pull requests, or issues.
- **Public repository**: Write all files for readers outside the project.
- **No Secrets in the Repo**: Never commit a token or personal paths.
- **Temporary Files**: Use `.tmp/` for work-in-progress files.
- **Documentation**: Update `README.md` in the same change when behavior changes.
