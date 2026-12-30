import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Editor, Options } from '../types'
import { readCustomPrompt, readProjectRoot, writeCustomPrompt } from './custom-prompt'
import { readHasGitWork } from './git'
import { buildPrompt } from './prompt'

const LABEL = 'Commit & push'
const SENDING_LABEL = 'Sending...'
const CUSTOM_PROMPT_LABEL = 'Custom prompt'

// Drawn as an image, so it cannot inherit the theme color. This gray is readable on light and dark.
const icon = (body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="#8a8a8a" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`

const PENCIL = '<path d="M2 14l.8-3.2L10.5 3a1.6 1.6 0 0 1 2.4 2.4l-7.7 7.8L2 14z"/>'

const ICON = icon('<circle cx="8" cy="11.5" r="2.5"/><path d="M1.5 11.5h4M10.5 11.5h4M8 9V1.5M5 4.5l3-3 3 3"/>')
const UNCHECKED_ICON = icon('<rect x="2" y="2" width="12" height="12" rx="2.5"/>')
const CHECKED_ICON = icon('<rect x="2" y="2" width="12" height="12" rx="2.5"/><path d="M5 8.2l2.2 2.2L11.2 6"/>')
const NO_CUSTOM_PROMPT_ICON = icon(PENCIL)
const CUSTOM_PROMPT_ICON = icon(`${PENCIL}<circle cx="12.5" cy="12.5" r="2.5" fill="#d97757" stroke="none"/>`)

// The app paints its own hover background on each button. This padding keeps it off the text.
// Horizontal only: vertical padding makes the whole band taller.
const PADDING = { paddingX: 'sm' } as const
// Desktop pads the band to 48px and drops vertical margins. A row shorter than its text overlaps that padding.
const DESKTOP_ROW_HEIGHT = 0.6
const HOVER = { color: 'text', dimColor: false, underline: true } as const

const CHECKBOXES: readonly { name: keyof Options; label: string }[] = [
  { name: 'useConventionalCommits', label: 'Conventional Commits' },
  { name: 'omitAiAttribution', label: 'No AI attribution' },
]

const hasGitWork = atom({ plugin: 'commit-and-push', key: 'hasGitWork' } as const, false)
const isSending = atom({ plugin: 'commit-and-push', key: 'isSending' } as const, false)
const hasCustomPrompt = atom({ plugin: 'commit-and-push', key: 'hasCustomPrompt' } as const, false)
const editor = atom({ plugin: 'commit-and-push', key: 'editor' } as const, null as Editor)
const options = atom({ plugin: 'commit-and-push', key: 'options' } as const, {
  useConventionalCommits: true,
  omitAiAttribution: true,
})

const refresh = async ($: EngineInterface): Promise<void> => {
  const isPending = await readHasGitWork($)
  await update($, hasGitWork, () => isPending)
}

const refreshCustomPrompt = async ($: EngineInterface): Promise<void> => {
  try {
    const text = await readCustomPrompt($, await readProjectRoot($))
    await update($, hasCustomPrompt, () => text !== '')
  } catch {
    // The marker is only a hint. A click reads the text again and reports a failure.
    await update($, hasCustomPrompt, () => false)
  }
}

export const register: Register = on => {
  // Not in $.state: a write there redraws the field on each key press.
  let draft = ''

  on('session.start', async ($, e, next) => {
    const started = await next(e)
    // A reload loses the draft, and one in the middle of a send would leave the button stuck.
    await update($, isSending, () => false)
    await update($, editor, () => null)
    // Not awaited, the first drawing can miss the update and leave the button hidden.
    await refresh($)
    await refreshCustomPrompt($)

    return started
  })

  on('turn.complete', async ($, e, next) => {
    const completed = await next(e)
    void refresh($)
    void refreshCustomPrompt($)

    return completed
  })

  on('classic.CwdChanged', async ($, e, next) => {
    const changed = await next(e)
    void refresh($)
    void refreshCustomPrompt($)

    return changed
  })

  // Changes made outside Claude raise no event. The user comes back to the window after making them.
  on('ui.message', { element: 'window-focus' }, async ($, e, next) => {
    void refresh($)

    return next(e)
  })

  // Not in the band: Desktop paints the band's background even around an element of zero size.
  on('ui.render', { component: 'BesidePrompt' }, ($, e, next) => {
    if (e.surface !== 'desktop') {
      return next(e)
    }
    const { Client } = $.ui.resolve(e)

    return <Client key="window-focus" module="./window-focus.tsx" props={null} width={0} height={0} />
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const hasWork = await read($, hasGitWork)
    const current = await read($, options)
    const isBusy = await read($, isSending)
    const isCustomized = await read($, hasCustomPrompt)
    const editing = await read($, editor)

    // A prompt sent mid-turn waits in a queue and would commit whatever that turn leaves behind.
    if (e.props.hasSurvey || e.props.isWorking || (!hasWork && editing === null)) {
      return next(e)
    }

    if (editing !== null) {
      const { projectRoot } = editing
      const projectName = projectRoot.split(/[\\/]/).filter(Boolean).at(-1) ?? projectRoot

      const save = async (value: string) => {
        const text = value.trim()
        try {
          await writeCustomPrompt($, projectRoot, text)
        } catch {
          $.ui.toast(`${CUSTOM_PROMPT_LABEL}: the text was not saved`)
          return
        }
        await update($, editor, () => null)
        await refreshCustomPrompt($)
      }

      const { Box, Button, Input, Text } = $.ui.resolve(e)

      return (
        <Box flexDirection="column" width="100%" gap="sm">
          <Text dimColor>
            {CUSTOM_PROMPT_LABEL} for {projectName}. Added to each {LABEL} message.
          </Text>
          <Box width="100%" alignItems="flex-start" gap="sm">
            <Box flexDirection="column" flexGrow={1}>
              <Input
                key="custom-prompt-text"
                rows={4}
                value={draft}
                placeholder="Example: Create a branch and put the ticket number in the commit message."
                // Desktop always draws a submit button next to the field. An empty label leaves a blank button.
                submitLabel="OK"
                autoFocus
                onInput={value => {
                  draft = value
                }}
                onSubmit={save}
              />
            </Box>
            <Button key="custom-prompt-cancel" label="Cancel" onPress={() => update($, editor, () => null)} />
          </Box>
        </Box>
      )
    }

    const toggle = (name: keyof Options) => () =>
      update($, options, value => ({ ...value, [name]: !value[name] }))

    const openEditor = async () => {
      try {
        const projectRoot = await readProjectRoot($)
        draft = await readCustomPrompt($, projectRoot)
        await update($, editor, () => ({ projectRoot }))
      } catch {
        $.ui.toast(`${CUSTOM_PROMPT_LABEL}: the saved text could not be read`)
      }
    }

    const send = async (text: string) => {
      try {
        const result = await $.prompt.submit({
          text,
          asUser: true,
          // Without consent the turn does not count as started by the person.
          consent: `Pressed "${LABEL}"`,
        })
        if (result.drop !== undefined) {
          $.ui.toast(`${LABEL}: ${result.drop}`)
        }
      } catch {
        $.ui.toast(`${LABEL}: the prompt was not sent`)
      } finally {
        await update($, isSending, () => false)
      }
    }

    // The submit settles only when the turn starts, after the user's own prompt hooks.
    // Returning it would keep the button waiting, and a second click would approve a second commit.
    const submit = async () => {
      if (await read($, isSending)) {
        return
      }
      await update($, isSending, () => true)
      try {
        // Read again: another session of this project may have changed the text.
        const customPrompt = await readCustomPrompt($, await readProjectRoot($))
        void send(buildPrompt(current, customPrompt))
      } catch {
        await update($, isSending, () => false)
        $.ui.toast(`${LABEL}: the custom prompt could not be read, nothing was sent`)
      }
    }

    const commitLabel = isBusy ? SENDING_LABEL : LABEL

    if (e.surface === 'terminal') {
      const { Box, Button } = $.ui.resolve(e)

      return (
        <Box justifyContent="center" flexWrap="wrap" columnGap={2}>
          <Button
            key="custom-prompt"
            label={`${CUSTOM_PROMPT_LABEL}${isCustomized ? ' *' : ''}`}
            plain
            dimColor
            onPress={openEditor}
          />
          {CHECKBOXES.map(({ name, label }) => (
            <Button
              key={name}
              label={`[${current[name] ? 'x' : ' '}] ${label}`}
              plain
              dimColor
              onPress={toggle(name)}
            />
          ))}
          <Button key="commit-and-push" label={commitLabel} plain dimColor onPress={submit} />
        </Box>
      )
    }

    const { Box, Button, Svg, Text } = $.ui.resolve(e)

    const item = (key: string, text: string, label: string, source: string, onPress: () => Promise<unknown>) => (
      <Button key={key} label={label} plain onPress={onPress}>
        <Box key={`${key}-content`} alignItems="center" gap="xs" {...PADDING}>
          <Svg source={source} alt="" width={14} height={14} />
          <Text size="footnote" dimColor hover={HOVER}>
            {text}
          </Text>
        </Box>
      </Button>
    )

    return (
      <Box
        width="100%"
        justifyContent="center"
        alignItems="center"
        height={e.surface === 'desktop' ? DESKTOP_ROW_HEIGHT : undefined}
      >
        <Box width="100%" justifyContent="center" alignItems="center" flexWrap="wrap" columnGap="xs">
          {item(
            'custom-prompt',
            CUSTOM_PROMPT_LABEL,
            `${CUSTOM_PROMPT_LABEL}: ${isCustomized ? 'set' : 'empty'}`,
            isCustomized ? CUSTOM_PROMPT_ICON : NO_CUSTOM_PROMPT_ICON,
            openEditor,
          )}
          {CHECKBOXES.map(({ name, label }) =>
            item(
              name,
              label,
              `${label}: ${current[name] ? 'on' : 'off'}`,
              current[name] ? CHECKED_ICON : UNCHECKED_ICON,
              toggle(name),
            ),
          )}
          {item('commit-and-push', commitLabel, commitLabel, ICON, submit)}
        </Box>
      </Box>
    )
  })
}
