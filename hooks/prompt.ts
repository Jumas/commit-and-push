import type { Options } from '../types'

export const buildPrompt = ({ useConventionalCommits, omitAiAttribution }: Options): string =>
  [
    'Commit and push the current changes in this repository.',
    '',
    'This request is my explicit approval for one commit operation and one push. Do not ask for approval again.',
    '',
    "- Follow the repository's own commit rules.",
    ...(useConventionalCommits ? ['- Use Conventional Commits for the commit message.'] : []),
    ...(omitAiAttribution
      ? ['- Do not add AI attribution: no Co-Authored-By line, footer, or label that names an AI tool.']
      : []),
    '- Stay on the current branch.',
    "- Leave out secrets, temporary files, and changes unrelated to this session's work. Name what you left out.",
    '- If there is nothing to commit but there are unpushed commits, push them.',
    '- Do not force-push and do not skip hooks.',
    '- If this is not a Git repository, there is no remote, a hook fails, or the push is rejected, stop and report it.',
  ].join('\n')
