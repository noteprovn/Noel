// Short synthesized bell tones keep the game self-contained offline.
let context, output
let enabled = true
let nextBeat = 0, beat = 0
const melody = [
  76, 0, 79, 76, 74, 0, 71, 0, 72, 74, 76, 0, 67, 0, 0, 0,
  69, 0, 72, 76, 79, 0, 81, 0, 79, 76, 74, 71, 72, 0, 0, 0
]

export function enable(on) {
  enabled = on
  if (on && !context && window.AudioContext) {
    context = new AudioContext()
    output = context.createGain()
    output.connect(context.destination)
  }
  if (context) {
    output.gain.value = on ? .45 : 0
    if (on && context.state === 'suspended') context.resume().catch(() => {})
  }
}

function note(midi, duration, gain, delay = 0, bend = 0) {
  if (!enabled || !context) return
  const start = context.currentTime + delay
  const tone = context.createOscillator()
  const level = context.createGain()
  const hz = 440 * 2 ** ((midi - 69) / 12)
  tone.frequency.setValueAtTime(hz, start)
  if (bend) tone.frequency.exponentialRampToValueAtTime(hz * 2 ** (bend / 12), start + duration)
  level.gain.setValueAtTime(.0001, start)
  level.gain.exponentialRampToValueAtTime(gain, start + .009)
  level.gain.exponentialRampToValueAtTime(.0001, start + duration)
  tone.connect(level).connect(output)
  tone.start(start)
  tone.stop(start + duration)
}

export function music() {
  if (!enabled || !context || context.currentTime < nextBeat) return
  const pitch = melody[beat]
  if (pitch) {
    note(pitch, .83, .071)
    note(pitch + 12, .3, .024)
  }
  if (beat % 4 === 0) note([48, 43, 48, 40, 41, 45, 43, 48][beat / 4], 1, .13)
  beat = (beat + 1) % melody.length
  nextBeat = context.currentTime + .255
}

export function sound(event, stars) {
  switch (event) {
    case 'start':
      beat = nextBeat = 0
      ;[67, 72, 76, 79].forEach((n, i) => note(n, .5, .2, i * .08))
      break
    case 'star': note([84, 86, 88, 91, 93][(stars - 1) % 5], .33, .16); break
    case 'heal': [79, 84, 88].forEach((n, i) => note(n, .56, .24, i * .08)); break
    case 'jump': note(60, .31, .22, 0, 16); break
    case 'slide': note(66, .24, .18, 0, -13); break
    case 'hit': note(53, .48, .4, 0, -22); break
    case 'caught': [64, 60, 55, 48].forEach((n, i) => note(n, .74, .28, i * .14)); break
    case 'click': note(79, .22, .16)
  }
}
