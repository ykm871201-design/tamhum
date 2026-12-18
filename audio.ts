let audio: AudioContext
export function tone(hz: number, d = 0.13) {
  if (!audio) return
  let osc = audio.createOscillator(),
    g = audio.createGain()
  osc.type = 'triangle'
  osc.frequency.value = hz
  osc.connect(g)
  g.connect(audio.destination)
  g.gain.setValueAtTime(0.065, audio.currentTime)
  g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + d)
  osc.start()
  osc.stop(audio.currentTime + d)
}
document.addEventListener(
  'click',
  () => {
    if (window.AudioContext) {
      audio ??= new AudioContext()
      audio.resume()
    }
  },
  true,
)
