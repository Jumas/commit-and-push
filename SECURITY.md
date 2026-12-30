# Security Policy

## Supported Versions

Only the latest version on `main` gets security fixes.

## Report a Vulnerability

Do not open a public issue for a vulnerability.

1. Open the [Security tab](https://github.com/Jumas/commit-and-push/security) of this repository.
2. Click "Report a vulnerability".
3. Describe the problem, the affected version, and the steps to reproduce it.

commit-and-push is a personal project. Replies come on a best-effort basis.

## Scope

In scope:

- A prompt that the mod sends without a click.
- A way for a repository or another person to change the text that the mod sends.
- A Git command from the mod that changes the repository or runs other code.
- Data that the mod sends anywhere other than the open Claude session.

Out of scope:

- What Claude does after it receives the message. The permission settings of Claude Code control this.
- Changes to the saved custom prompt by the local user.
- Other plugins that the user installed.
