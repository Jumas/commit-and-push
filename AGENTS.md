# commit-and-push Agent Guidelines

## Goal
The user is tired of typing "commit and push" in every Claude Code session.
This mod adds a **Commit & push** button above the prompt box in Claude Desktop.
One click tells the open session to commit and push its changes.

The mod must work in Claude Desktop on Windows and on Linux.

## Core Architecture
- **Claude Code mod**: A plugin with one hooks module. It has no build step and no dependencies.
- **Manifest**: `.claude-plugin/plugin.json` holds the name and version.
- **Marketplace**: `.claude-plugin/marketplace.json` lets Claude install the mod from this repository.
- **Button**: `hooks/register.tsx` draws the button and the checkboxes, and submits the prompt.
- **Git check**: `hooks/git.ts` reads whether there is anything to commit or push.
- **State**: `types/index.d.ts` declares the values that the mod keeps in `$.state`.
- **Prompt**: `hooks/prompt.ts` builds the text that the session receives.
- **Tests**: `hooks/register.test.ts` runs in the Claude Code test kit.

## Design Rules
- **Read-only Git in the mod**: The mod may only read Git state. The session commits and pushes, so it can apply the rules of each project.
- **Shown only when useful**: Show the button only if there are uncommitted changes, or unpushed commits and a remote.
- **Quiet look**: Keep the button small, dim, and at the right edge.
- **One click, one approval**: A click approves one commit operation and one push in the open session. The prompt MUST say so.
- **No automatic runs**: Never submit the prompt without a click.
- **Hidden while busy**: Do not show the button during a turn. A queued commit could include unfinished work.
- **Short prompt**: The prompt holds only the request, the approval, and the checkbox rules. Do not add other rules. Do not name a branch: some projects require a new one.
- **One send at a time**: Ignore clicks until the submitted turn starts. A second click would approve a second commit.
- **Checkboxes**: "Conventional Commits" and "No AI attribution" each add one rule to the prompt. Both MUST be on in each new session.

## API Reference
- The mod API changes between Claude Code versions. Do not write API calls from memory.
- Load the `plugin-authoring` skill first. It provides the types and examples for the installed version.

## Workflow and Quality
- **Validation**: Run `claude plugin validate .` and `claude plugin test .` after each code change.
- **Version**: Increase `version` in `plugin.json` for each release. Installed copies update by version.
- **Git Protocol**: Agents MUST NOT stage, commit, or push changes without an explicit user request for EVERY individual commit. Approval for one task does not grant blanket permission for subsequent ones. The agent MUST provide a 'Hard Stop' before any Git operation, explicitly asking: "I am ready to commit/push these changes. Do you approve?" and waiting for a positive response. A click on the **Commit & push** button is that positive response, for one commit operation and one push. There are NO other exceptions.
- **Releases**: Creating or pushing a version tag is a Git operation. It needs the same explicit approval.
- **Git Commits**: Use Conventional Commits (`feat:`, `fix:`, `docs:`, `refactor:`, `chore:`, `style:`, `test:`, `ci:`). No AI attribution in commit messages, pull requests, or issues.
- **No Secrets in the Repo**: Never commit a token or personal paths.
- **Temporary Files**: Use `.tmp/` for work-in-progress files.
- **Documentation**: Update `README.md` in the same change when behavior changes.
