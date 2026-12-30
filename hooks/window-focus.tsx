import type { ClientModule } from 'claude-code'

const WindowFocus: ClientModule<null, boolean> = (_, surface) => {
  const { Box } = surface.elements
  if (surface.state !== surface.isWindowFocused) {
    if (surface.state === false) {
      surface.post('focused')
    }
    surface.setState(surface.isWindowFocused)
  }

  return <Box width={0} height={0} />
}

export default WindowFocus
