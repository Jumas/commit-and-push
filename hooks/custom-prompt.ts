import type { EngineInterface } from 'claude-code'

const storeKey = (projectRoot: string): string => `customPrompt:${projectRoot}`

// The engine refuses to load the mod if `$` is passed to an arrow function from another file.
export async function readProjectRoot($: EngineInterface): Promise<string> {
  const repo = await $.session.repo()

  return repo?.root ?? (await $.session.root())
}

export async function readCustomPrompt($: EngineInterface, projectRoot: string): Promise<string> {
  const value = await $.store.get(storeKey(projectRoot))

  return typeof value === 'string' ? value : ''
}

export async function writeCustomPrompt(
  $: EngineInterface,
  projectRoot: string,
  text: string,
): Promise<void> {
  if (text === '') {
    await $.store.delete(storeKey(projectRoot))
  } else {
    await $.store.set(storeKey(projectRoot), text)
  }
}
