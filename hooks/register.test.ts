import type { On } from 'claude-code'
import { expect, mock, test } from 'claude-code/testing'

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

const answerProject = (on: On, root = '/work/app', saved: Record<string, string> = {}) => {
  mock.store(on, saved)
  on('session.repo', () => ({ value: { root, remote: null, internal: false, name: null } }))
}

const START = { cwd: '/', surface: 'desktop', isInteractive: true } as const

test('a press submits the prompt once', async ($, on) => {
  const submitted: string[] = []
  answerProject(on)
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
    expect(submitted).toEqual([buildPrompt({ useConventionalCommits: true, omitAiAttribution: true }, '')])
    await ui.unmount()
  }
})

test('the button is hidden during a turn and a survey', async ($, on) => {
  answerProject(on)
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
    answerProject(on)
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
  answerProject(on)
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

test('the button follows Git when the user comes back to the window', async ($, on) => {
  let git: Git = {}
  let runs = 0
  answerProject(on)
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('process.run', (_, e) => {
    runs += 1

    return answerGit(git, e.argv)
  })
  await $.session.start(START)
  const band = await $.ui.mount({ ...BAND, surface: 'desktop', props: PROPS })
  const beside = await $.ui.mount({
    plugin: 'commit-and-push',
    component: 'BesidePrompt',
    surface: 'desktop',
    // No free room beside the prompt, as in a narrow window.
    props: { maxColumns: 0, floatRows: 0, floatColumns: 0, isWorking: false, view: {} },
  })
  const runsAtStart = runs

  git = { status: ' M a.ts\n' }
  await beside.setWindowFocused(false)
  expect(runs).toBe(runsAtStart)
  await beside.setWindowFocused(true)
  expect(await band.find(BUTTON)).toBeDefined()

  git = {}
  await beside.setWindowFocused(false)
  await beside.setWindowFocused(true)
  expect(await band.find(BUTTON)).toBeUndefined()
  // Desktop draws an empty band around anything the mod leaves there.
  expect(await band.find({ type: 'Client' })).toBeUndefined()
  await beside.unmount()
  await band.unmount()
})

test('each checkbox adds or removes only its own rule', async ($, on) => {
  let submitted = ''
  answerProject(on)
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
  let markSubmitted = () => {}
  const isSubmitted = new Promise<void>(resolve => {
    markSubmitted = resolve
  })
  answerProject(on)
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('process.run', (_, e) => answerGit({ status: ' M a.ts\n' }, e.argv))
  on('prompt.submit', async (_, e) => {
    submitted.push(e.text)
    await new Promise<void>(resolve => {
      start = resolve
      markSubmitted()
    })

    return { text: e.text }
  })
  await $.session.start(START)
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop', props: PROPS })

  const first = ui.press(BUTTON)
  // If nothing is submitted, this ends at the time limit. A loop of resolved promises would block the run.
  await isSubmitted
  await ui.press(BUTTON)
  start()
  await first

  expect(submitted.length).toBe(1)
  expect((await ui.find(BUTTON))?.text).toContain('Commit & push')
  await ui.unmount()
})

const ALL_ON = { useConventionalCommits: true, omitAiAttribution: true }

test('a saved custom prompt is added for its project only', async ($, on) => {
  let root = '/work/app'
  let submitted = ''
  mock.store(on)
  on('session.repo', () => ({ value: { root, remote: null, internal: false, name: null } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('process.run', (_, e) => answerGit({ status: ' M a.ts\n' }, e.argv))
  on('prompt.submit', (_, e) => {
    submitted = e.text

    return { text: e.text }
  })
  await $.session.start(START)

  for (const surface of ['desktop', 'terminal'] as const) {
    root = '/work/app'
    const text = `Create a branch.\nUse ${surface}.`
    const ui = await $.ui.mount({ ...BAND, surface, props: PROPS })
    await ui.press({ key: 'custom-prompt' })
    expect(await ui.find(BUTTON)).toBeUndefined()
    await ui.input({ key: 'custom-prompt-text', text, kind: 'submit' })

    await ui.press(BUTTON)
    expect(submitted).toBe(buildPrompt(ALL_ON, text))
    expect(submitted).toContain(`Co-Authored-By lines.\n${text}`)

    root = '/work/other'
    await ui.press(BUTTON)
    expect(submitted).toBe(buildPrompt(ALL_ON, ''))
    await ui.unmount()
  }
})

test('Cancel keeps the saved text, OK saves, and an empty text clears it', async ($, on) => {
  let submitted = ''
  answerProject(on, '/work/app', { 'customPrompt:/work/app': 'Old text.' })
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('process.run', (_, e) => answerGit({ status: ' M a.ts\n' }, e.argv))
  on('prompt.submit', (_, e) => {
    submitted = e.text

    return { text: e.text }
  })
  await $.session.start(START)
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop', props: PROPS })
  const readSent = async () => {
    await ui.press(BUTTON)

    return submitted
  }

  await ui.press({ key: 'custom-prompt' })
  await ui.input({ key: 'custom-prompt-text', text: 'Dropped.', kind: 'change' })
  await ui.press({ key: 'custom-prompt-cancel' })
  expect(await readSent()).toBe(buildPrompt(ALL_ON, 'Old text.'))

  await ui.press({ key: 'custom-prompt' })
  await ui.input({ key: 'custom-prompt-text', text: 'New text.', kind: 'submit' })
  expect(await readSent()).toBe(buildPrompt(ALL_ON, 'New text.'))

  await ui.press({ key: 'custom-prompt' })
  await ui.input({ key: 'custom-prompt-text', text: '  ', kind: 'submit' })
  expect(await readSent()).toBe(buildPrompt(ALL_ON, ''))
  await ui.unmount()
})
