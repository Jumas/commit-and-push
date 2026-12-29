export type HasGitWork = boolean

export type Options = { useConventionalCommits: boolean; omitAiAttribution: boolean }

declare module 'claude-code' {
  interface PluginState {
    'commit-and-push': { hasGitWork: HasGitWork; options: Options }
  }
}
