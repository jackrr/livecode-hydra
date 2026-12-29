import Hydra from 'hydra-synth'
import { EditorView, basicSetup } from 'codemirror'
import { keymap } from '@codemirror/view'
import { Prec } from '@codemirror/state'
import { javascript } from '@codemirror/lang-javascript'
import { oneDark } from '@codemirror/theme-one-dark'
import { cc, note, initMidi } from './midi.js'
import { loadSketch, saveSketch, listSketches } from './sketches.js'

const DEFAULT_CODE = `// ctrl+enter: line · ctrl+shift+enter: all · alt+enter: block
// ctrl+s: save as · ctrl+o: open · ctrl+shift+h: hide editor · ctrl+shift+f: fullscreen
// audio: () => a.fft[0] · midi: () => cc[1], () => note[60]

osc(10, 0.1, () => 1 + a.fft[0] * 2)
  .rotate(() => cc[1] * Math.PI)
  .kaleid(4)
  .out()
`

const statusEl = document.getElementById('status')
const editorEl = document.getElementById('editor')
const canvas = document.getElementById('hydra')

let statusTimer
function log(msg, isError = false) {
  statusEl.textContent = msg
  statusEl.classList.toggle('error', isError)
  clearTimeout(statusTimer)
  if (!isError) statusTimer = setTimeout(() => (statusEl.textContent = ''), 3000)
}

canvas.width = window.innerWidth
canvas.height = window.innerHeight
const hydra = new Hydra({ canvas, detectAudio: true, makeGlobal: true })
window.addEventListener('resize', () => hydra.setResolution(window.innerWidth, window.innerHeight))

window.cc = cc
window.note = note
initMidi(log).catch(e => log(`MIDI: ${e.message}`, true))

async function run(code) {
  try {
    await (0, eval)(`(async () => {\n${code}\n})()`)
    log('ok')
  } catch (e) {
    log(String(e), true)
  }
}

function lineRange(state) {
  const line = state.doc.lineAt(state.selection.main.head)
  return [line.from, line.to]
}

function blockRange(state) {
  const doc = state.doc
  let start = doc.lineAt(state.selection.main.head).number
  let end = start
  while (start > 1 && doc.line(start - 1).text.trim()) start--
  while (end < doc.lines && doc.line(end + 1).text.trim()) end++
  return [doc.line(start).from, doc.line(end).to]
}

function evalRange(view, [from, to]) {
  const sel = view.state.selection.main
  const code = sel.empty ? view.state.sliceDoc(from, to) : view.state.sliceDoc(sel.from, sel.to)
  run(code)
  return true
}

let currentName = new URLSearchParams(location.search).get('sketch') || 'latest'

async function saveAs(view) {
  const name = prompt('Save as:', currentName === 'latest' ? '' : currentName)?.trim()
  if (!name) return true
  try {
    await saveSketch(name, view.state.doc.toString())
    currentName = name
    log(`saved sketches/${name}.js`)
  } catch (e) {
    log(`save failed: ${e.message}`, true)
  }
  return true
}

async function open(view) {
  const names = await listSketches()
  const name = prompt(`Open (${names.join(', ')}):`, '')?.trim()
  if (!name) return true
  const code = await loadSketch(name)
  if (code == null) return log(`not found: ${name}`, true), true
  currentName = name
  view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: code } })
  run(code)
  return true
}

function toggleEditor() {
  editorEl.classList.toggle('hidden')
  statusEl.classList.toggle('hidden')
  if (!editorEl.classList.contains('hidden')) view.focus()
  return true
}

function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen()
  else document.documentElement.requestFullscreen()
  return true
}

let autosaveTimer
const autosave = EditorView.updateListener.of(update => {
  if (!update.docChanged) return
  clearTimeout(autosaveTimer)
  autosaveTimer = setTimeout(() => {
    saveSketch('latest', update.state.doc.toString()).catch(e => log(`autosave failed: ${e.message}`, true))
  }, 500)
})

const keys = Prec.highest(keymap.of([
  { key: 'Mod-Enter', run: v => evalRange(v, lineRange(v.state)) },
  { key: 'Shift-Mod-Enter', run: v => evalRange(v, [0, v.state.doc.length]) },
  { key: 'Alt-Enter', run: v => evalRange(v, blockRange(v.state)) },
  { key: 'Mod-s', run: v => (saveAs(v), true) },
  { key: 'Mod-o', run: v => (open(v), true) },
]))

window.addEventListener('keydown', e => {
  if (!(e.ctrlKey || e.metaKey) || !e.shiftKey) return
  const k = e.key.toLowerCase()
  if (k === 'h') toggleEditor()
  else if (k === 'f') toggleFullscreen()
  else return
  e.preventDefault()
})

const initial = (await loadSketch(currentName)) ?? (await loadSketch('latest')) ?? DEFAULT_CODE

const view = new EditorView({
  doc: initial,
  parent: editorEl,
  extensions: [basicSetup, javascript(), oneDark, keys, autosave, EditorView.lineWrapping],
})
view.focus()
run(initial)
