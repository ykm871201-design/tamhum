let audio: AudioContext | null = null
export function tone(hz: number, d = 0.13) {
  if (!audio || audio.state !== 'running') return
  const osc = audio.createOscillator(),
    g = audio.createGain()
  osc.type = 'triangle'
  osc.frequency.value = hz
  osc.connect(g)
  g.connect(audio.destination)
  g.gain.setValueAtTime(0.065, audio.currentTime)
  g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + d)
  osc.onended = () => {
    osc.disconnect()
    g.disconnect()
  }
  osc.start()
  osc.stop(audio.currentTime + d)
}
function unlock() {
  if (!window.AudioContext) return
  audio ??= new AudioContext()
  if (audio.state === 'suspended') void audio.resume()
}
for (const ev of ['pointerdown', 'keydown', 'click'] as const)
  document.addEventListener(ev, unlock, { capture: true, passive: true })
