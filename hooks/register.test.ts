import { expect, test } from 'claude-code/testing'

import { buildPrompt } from './prompt'

const PROPS = {
  hasSurvey: false,
  isCollapsed: false,
  isWorking: false,
  maxRows: 10,
  bodyColumns: 80,
  scroll: { offset: 0, bodyRows: 10 },
  view: {},
}

const BAND = {
  plugin: 'commit-and-push',
  component: 'AbovePrompt',
} as const

const BUTTON = { key: 'commit-and-push' }

type Git = { status?: string; remote?: string; unpushed?: string; exitCode?: number }

const answerGit = (git: Git, argv: readonly string[]) => ({
  value: {
    exitCode: git.exitCode ?? 0,
    stdout:
      (argv.includes('status') ? git.status : argv.includes('remote') ? git.remote : git.unpushed) ?? '',
    stderr: '',
    isStdoutTruncated: false,
    isStderrTruncated: false,
  },
})

const START = { cwd: '/', surface: 'desktop', isInteractive: true } as const

test('a press submits the prompt once', async ($, on) => {
  const submitted: string[] = []
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('process.run', (_, e) => answerGit({ status: ' M a.ts\n' }, e.argv))
  on('prompt.submit', (_, e) => {
    submitted.push(e.text)

    return { text: e.text }
  })
  await $.session.start(START)

  for (const surface of ['desktop', 'terminal', 'vscode', 'mobile'] as const) {
    submitted.length = 0
    const ui = await $.ui.mount({ ...BAND, surface, props: PROPS })
    expect(await ui.find(BUTTON)).toBeDefined()
    expect(submitted).toEqual([])

    await ui.press(BUTTON)
    expect(submitted).toEqual([buildPrompt({ useConventionalCommits: true, omitAiAttribution: true })])
    await ui.unmount()
  }
})

test('the button is hidden during a turn and a survey', async ($, on) => {
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('process.run', (_, e) => answerGit({ status: ' M a.ts\n' }, e.argv))
  await $.session.start(START)

  for (const state of [{ isWorking: true }, { hasSurvey: true }]) {
    const ui = await $.ui.mount({ ...BAND, surface: 'desktop', props: { ...PROPS, ...state } })
    expect(await ui.find(BUTTON)).toBeUndefined()
    await ui.unmount()
  }
})

const CASES: readonly { name: string; git: Git; isShown: boolean }[] = [
  { name: 'changed files', git: { status: '?? new.ts\n' }, isShown: true },
  { name: 'unpushed commits', git: { remote: 'origin\n', unpushed: 'abc123\n' }, isShown: true },
  { name: 'a clean, pushed repository', git: { remote: 'origin\n' }, isShown: false },
  { name: 'commits but no remote', git: { unpushed: 'abc123\n' }, isShown: false },
  { name: 'no repository', git: { exitCode: 128 }, isShown: false },
]

for (const { name, git, isShown } of CASES) {
  test(`${name}: the button is ${isShown ? 'shown' : 'hidden'}`, async ($, on) => {
    on('session.start', (_, e) => ({ cwd: e.cwd }))
    on('process.run', (_, e) => answerGit(git, e.argv))
    await $.session.start(START)

    const ui = await $.ui.mount({ ...BAND, surface: 'desktop', props: PROPS })
    expect((await ui.find(BUTTON)) !== undefined).toBe(isShown)
    await ui.unmount()
  })
}

test('the button follows Git after a turn and a folder change', async ($, on) => {
  let git: Git = {}
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('turn.complete', () => ({ text: '' }))
  on('classic.CwdChanged', () => ({}))
  on('process.run', (_, e) => answerGit(git, e.argv))
  await $.session.start(START)
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop', props: PROPS })
  expect(await ui.find(BUTTON)).toBeUndefined()

  git = { status: ' M a.ts\n' }
  await $.turn.complete({ reason: 'answer', answer: '', durationMs: 1, isAborted: false, turnId: 't1' })
  expect(await ui.find(BUTTON)).toBeDefined()

  git = {}
  await $.classic.CwdChanged({ old_cwd: '/', new_cwd: '/other' })
  expect(await ui.find(BUTTON)).toBeUndefined()
  await ui.unmount()
})

test('each checkbox adds or removes only its own rule', async ($, on) => {
  let submitted = ''
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('process.run', (_, e) => answerGit({ status: ' M a.ts\n' }, e.argv))
  on('prompt.submit', (_, e) => {
    submitted = e.text

    return { text: e.text }
  })
  await $.session.start(START)
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop', props: PROPS })
  const pressAndRead = async (key: string) => {
    await ui.press({ key })
    await ui.press(BUTTON)

    return [submitted.includes('Conventional Commits'), submitted.includes('AI attribution')]
  }

  expect(await pressAndRead('useConventionalCommits')).toEqual([false, true])
  expect(await pressAndRead('omitAiAttribution')).toEqual([false, false])
  expect(await pressAndRead('useConventionalCommits')).toEqual([true, false])
  expect(await pressAndRead('omitAiAttribution')).toEqual([true, true])
  await ui.unmount()
})

test('a second click while the prompt is being sent does nothing', async ($, on) => {
  const submitted: string[] = []
  let start = () => {}
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('process.run', (_, e) => answerGit({ status: ' M a.ts\n' }, e.argv))
  on('prompt.submit', async (_, e) => {
    submitted.push(e.text)
    await new Promise<void>(resolve => {
      start = resolve
    })

    return { text: e.text }
  })
  await $.session.start(START)
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop', props: PROPS })

  const first = ui.press(BUTTON)
  while (submitted.length === 0) {
    await Promise.resolve()
  }
  await ui.press(BUTTON)
  start()
  await first

  expect(submitted.length).toBe(1)
  expect((await ui.find(BUTTON))?.text).toContain('Commit & push')
  await ui.unmount()
})
