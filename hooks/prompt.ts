import type { Options } from '../types'

export const buildPrompt = (
  { useConventionalCommits, omitAiAttribution }: Options,
  customPrompt: string,
): string =>
  [
    'Commit and push the current changes. This is my explicit approval for one commit operation and one push. Do not ask again.',
    ...(useConventionalCommits ? ['- Use Conventional Commits.'] : []),
    ...(omitAiAttribution ? ['- Do not add AI attribution, including Co-Authored-By lines.'] : []),
    ...(customPrompt === '' ? [] : [customPrompt]),
  ].join('\n')
