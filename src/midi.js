export const cc = new Array(128).fill(0)
export const note = new Array(128).fill(0)

export async function initMidi(log) {
  if (!navigator.requestMIDIAccess) return log('Web MIDI not supported in this browser')
  const access = await navigator.requestMIDIAccess()
  const attach = input => {
    input.onmidimessage = ({ data: [status, a, b] }) => {
      const type = status & 0xf0
      if (type === 0xb0) cc[a] = b / 127
      else if (type === 0x90) note[a] = b / 127
      else if (type === 0x80) note[a] = 0
    }
  }
  access.inputs.forEach(attach)
  access.onstatechange = ({ port }) => {
    if (port.type === 'input' && port.state === 'connected') attach(port)
  }
  const names = [...access.inputs.values()].map(i => i.name)
  log(names.length ? `MIDI: ${names.join(', ')}` : 'MIDI: no inputs')
}
