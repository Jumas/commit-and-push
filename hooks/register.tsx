import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Options } from '../types'
import { readHasGitWork } from './git'
import { buildPrompt } from './prompt'

const LABEL = 'Commit & push'
const SENDING_LABEL = 'Sending...'

// Drawn as an image, so it cannot inherit the theme color. This gray is readable on light and dark.
const icon = (body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="#8a8a8a" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`

const ICON = icon('<circle cx="8" cy="11.5" r="2.5"/><path d="M1.5 11.5h4M10.5 11.5h4M8 9V1.5M5 4.5l3-3 3 3"/>')
const UNCHECKED_ICON = icon('<rect x="2" y="2" width="12" height="12" rx="2.5"/>')
const CHECKED_ICON = icon('<rect x="2" y="2" width="12" height="12" rx="2.5"/><path d="M5 8.2l2.2 2.2L11.2 6"/>')

// The app paints its own hover background on each button. This padding keeps it off the text.
const PADDING = { paddingX: 'sm', paddingY: 'xs' } as const
const HOVER = { color: 'text', dimColor: false, underline: true } as const

const CHECKBOXES: readonly { name: keyof Options; label: string }[] = [
  { name: 'useConventionalCommits', label: 'Conventional Commits' },
  { name: 'omitAiAttribution', label: 'No AI attribution' },
]

const hasGitWork = atom({ plugin: 'commit-and-push', key: 'hasGitWork' } as const, false)
const isSending = atom({ plugin: 'commit-and-push', key: 'isSending' } as const, false)
const options = atom({ plugin: 'commit-and-push', key: 'options' } as const, {
  useConventionalCommits: true,
  omitAiAttribution: true,
})

const refresh = async ($: EngineInterface): Promise<void> => {
  const isPending = await readHasGitWork($)
  await update($, hasGitWork, () => isPending)
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const started = await next(e)
    // A reload in the middle of a send would leave the button stuck.
    await update($, isSending, () => false)
    // Not awaited, the first drawing can miss the update and leave the button hidden.
    await refresh($)

    return started
  })

  on('turn.complete', async ($, e, next) => {
    const completed = await next(e)
    void refresh($)

    return completed
  })

  on('classic.CwdChanged', async ($, e, next) => {
    const changed = await next(e)
    void refresh($)

    return changed
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const hasWork = await read($, hasGitWork)
    const current = await read($, options)
    const isBusy = await read($, isSending)

    // A prompt sent mid-turn waits in a queue and would commit whatever that turn leaves behind.
    if (!hasWork || e.props.hasSurvey || e.props.isWorking) {
      return next(e)
    }

    const toggle = (name: keyof Options) => () =>
      update($, options, value => ({ ...value, [name]: !value[name] }))

    const send = async () => {
      try {
        const result = await $.prompt.submit({
          text: buildPrompt(current),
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
      void send()
    }

    if (e.surface === 'terminal') {
      const { Box, Button } = $.ui.resolve(e)

      return (
        <Box justifyContent="flex-end" flexWrap="wrap" columnGap={2}>
          {CHECKBOXES.map(({ name, label }) => (
            <Button
              key={name}
              label={`[${current[name] ? 'x' : ' '}] ${label}`}
              plain
              dimColor
              onPress={toggle(name)}
            />
          ))}
          <Button key="commit-and-push" label={isBusy ? SENDING_LABEL : LABEL} plain dimColor onPress={submit} />
        </Box>
      )
    }

    const { Box, Button, Svg, Text } = $.ui.resolve(e)

    return (
      <Box width="100%" justifyContent="flex-end" alignItems="center" flexWrap="wrap" columnGap="xs">
        {CHECKBOXES.map(({ name, label }) => (
          <Button
            key={name}
            label={`${label}: ${current[name] ? 'on' : 'off'}`}
            plain
            onPress={toggle(name)}
          >
            <Box key={`${name}-content`} alignItems="center" gap="xs" {...PADDING}>
              <Svg source={current[name] ? CHECKED_ICON : UNCHECKED_ICON} alt="" width={14} height={14} />
              <Text size="footnote" dimColor hover={HOVER}>
                {label}
              </Text>
            </Box>
          </Button>
        ))}
        <Button key="commit-and-push" label={isBusy ? SENDING_LABEL : LABEL} plain onPress={submit}>
          <Box key="content" alignItems="center" gap="xs" {...PADDING}>
            <Svg source={ICON} alt="" width={14} height={14} />
            <Text size="footnote" dimColor hover={HOVER}>
              {isBusy ? SENDING_LABEL : LABEL}
            </Text>
          </Box>
        </Button>
      </Box>
    )
  })
}
