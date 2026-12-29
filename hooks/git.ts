import type { EngineInterface } from 'claude-code'

// The engine refuses to load the mod if `$` is passed to an arrow function from another file.
async function git($: EngineInterface, ...args: string[]): Promise<string> {
  // Optional locks would make this check collide with Git commands the user or the session runs.
  const { exitCode, stdout } = await $.process.run(['git', '--no-optional-locks', ...args], {
    timeoutMs: 5000,
  })

  return exitCode === 0 ? stdout.trim() : ''
}

export async function readHasGitWork($: EngineInterface): Promise<boolean> {
  try {
    if (await git($, 'status', '--porcelain')) {
      return true
    }

    // Without a remote, every commit counts as unpushed.
    if (!(await git($, 'remote'))) {
      return false
    }

    return (await git($, 'rev-list', '--max-count=1', 'HEAD', '--not', '--remotes')) !== ''
  } catch {
    return false
  }
}
