export type HasGitWork = boolean

export type Options = { useConventionalCommits: boolean; omitAiAttribution: boolean }

export type IsSending = boolean

export type HasCustomPrompt = boolean

export type Editor = { projectRoot: string } | null

declare module 'claude-code' {
  interface PluginState {
    'commit-and-push': {
      hasGitWork: HasGitWork
      options: Options
      isSending: IsSending
      hasCustomPrompt: HasCustomPrompt
      editor: Editor
    }
  }
}
