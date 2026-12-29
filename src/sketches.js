export async function loadSketch(name) {
  const res = await fetch(`/api/sketches/${encodeURIComponent(name)}`)
  if (!res.ok) return null
  return res.text()
}

export async function saveSketch(name, code) {
  const res = await fetch(`/api/sketches/${encodeURIComponent(name)}`, { method: 'PUT', body: code })
  if (!res.ok) throw new Error(await res.text())
}

export async function listSketches() {
  const res = await fetch('/api/sketches/')
  return res.ok ? res.json() : []
}
