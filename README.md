# hydra

Live-coding [hydra](https://hydra.ojack.xyz) in a fullscreen browser tab.

```sh
npm install
npm start
```

Every edit autosaves to `sketches/latest.js`, which is loaded on startup. Open `?sketch=<name>` to start from a saved sketch.

## Keys

| Key | Action |
| --- | --- |
| `Ctrl+Enter` | eval line (or selection) |
| `Ctrl+Shift+Enter` | eval all |
| `Alt+Enter` | eval block |
| `Ctrl+S` | save as `sketches/<name>.js` |
| `Ctrl+O` | open a sketch |
| `Ctrl+Shift+H` | hide/show editor |
| `Ctrl+Shift+F` | toggle fullscreen |

## Inputs

Wrap inputs in a function so they're read every frame:

- Audio (mic): `() => a.fft[0]`; see hydra's `a.setBins`, `a.setSmooth`, `a.show()`
- MIDI CC: `() => cc[1]` (0–1)
- MIDI notes: `() => note[60]` (velocity 0–1, 0 on note-off)

```js
osc(10, 0.1, () => a.fft[0] * 4)
  .rotate(() => cc[1] * Math.PI)
  .out()
```
