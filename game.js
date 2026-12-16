import { Run } from './runner.js'
import { loadArt, render, effect } from './scene.js'
import { enable, music, sound } from './audio.js'

const $ = id => document.getElementById(id)
const panel = $('panel')
const storage = {
  get(key) {
    try { return localStorage.getItem('noel.' + key) } catch { return null }
  },
  set(key, value) {
    try { localStorage.setItem('noel.' + key, value) } catch { /* Private browsing */ }
  }
}
let best = Number(storage.get('best')) || 0
let audio = storage.get('sound') !== 'off'
let mode = 'menu'
let run, pointer
let trail = 0
let previous = performance.now()
let repaint = true
window.addEventListener('resize', () => { repaint = true })
let art = loadArt().then(() => true, () => false)
const meters = n => n.toLocaleString('vi-VN') + ' m'

function icon(id, symbol, label) {
  const button = $(id)
  button.title = label
  button.setAttribute('aria-label', label)
  button.querySelector('use').setAttribute('href', '#' + symbol)
}

function soundIcon() {
  icon('sound', audio ? 'speaker' : 'muted', audio ? 'Tắt âm thanh' : 'Bật âm thanh')
}

function updateHud() {
  $('stars').textContent = run.stars
  $('lives').setAttribute('aria-label', run.lives + ' tim')
  Array.from($('lives').children).forEach((heart, i) => heart.classList.toggle('lost', i >= run.lives))
}

function record() {
  if (run && run.meters > best) {
    best = run.meters
    storage.set('best', best)
  }
  $('best').textContent = meters(best)
}

function show(next) {
  mode = next
  repaint = true
  pointer = null
  const menu = !run
  const playing = next === 'playing'
  for (const id of ['menu', 'cover', 'record']) $(id).hidden = !menu
  $('hud').hidden = menu
  $('screen').hidden = !menu || !document.fullscreenEnabled
  $('pause').hidden = $('controls').hidden = !playing
  if (next === 'menu' || playing || next === 'caught') {
    if (panel.open) panel.close()
    document.activeElement?.blur()
    return
  }
  const help = next === 'help', over = next === 'over', failed = next === 'failed'
  $('heading').textContent = help ? 'Cách chơi' : over ? 'Hết lượt!' : failed ? 'Lỗi tải hình' : 'Tạm dừng'
  $('rules').hidden = !help
  $('results').hidden = help
  $('close').hidden = over
  $('home').hidden = help || failed
  $('action').querySelector('span').textContent = help ? 'Chơi ngay' : over ? 'Chơi lại' : failed ? 'Thử lại' : 'Tiếp tục'
  if (run) {
    $('total').textContent = meters(run.meters)
    $('count').textContent = run.stars
    $('summary').textContent = over ? 'Quái cầu tuyết đã bắt kịp Cáo Nhỏ!' : 'Cáo Nhỏ đang nghỉ chân.'
    $('high').textContent = over && run.meters > best ? 'Kỷ lục mới!' : 'Kỷ lục: ' + meters(Math.max(best, run.meters))
    if (over) record()
  } else if (failed) {
    $('summary').textContent = 'Hãy kiểm tra kết nối mạng rồi thử lại.'
  }
  if (!panel.open) panel.showModal()
}

async function start() {
  if (mode === 'loading') return
  $('play').setAttribute('aria-busy', 'true')
  enable(audio)
  mode = 'loading'
  const ready = await art
  $('play').removeAttribute('aria-busy')
  if (!ready) {
    show('failed')
    art = loadArt().then(() => true, () => false)
    return
  }
  run = new Run()
  trail = 0
  render(null, 0)
  $('distance').textContent = meters(0)
  updateHud()
  show('playing')
  sound('start')
  previous = performance.now()
  if (document.hidden) pause()
}

function pause() {
  if (mode === 'playing') show('paused')
}

function resume() {
  previous = performance.now()
  show('playing')
}

function home() {
  record()
  run = null
  show('menu')
}

function togglePanel() {
  if (mode === 'playing') pause()
  else if (mode === 'paused') resume()
  else if (panel.open && mode !== 'loading') home()
}

function event(type, item) {
  sound(type, run.stars)
  if (type !== 'jump' && type !== 'slide') effect(type, run, item)
  if (type === 'caught') show('caught')
  if (type !== 'land') updateHud()
}

function move(action) {
  if (mode !== 'playing') return
  const result = run.input(action)
  if (result) event(result)
}

function frame(now) {
  const dt = Math.min(.1, (now - previous) / 1000)
  previous = now
  if (mode === 'playing' || mode === 'caught') {
    const before = run.meters
    // Small substeps keep the hitboxes reliable even on slow displays.
    for (let left = dt; left > 0; left -= 1 / 120) run.step(Math.min(left, 1 / 120), event)
    if (before !== run.meters) $('distance').textContent = meters(run.meters)
    if (!run.jump && run.time > trail) {
      effect('trail', run)
      trail = run.time + .042
    }
    if (run.lives) music()
    if (run.caught > .72) show('over')
  }
  if (repaint || mode === 'playing' || mode === 'caught' || mode === 'menu') {
    render(run, now / 1000)
    repaint = false
  }
  requestAnimationFrame(frame)
}

$('sound').onclick = () => {
  audio = !audio
  storage.set('sound', audio ? 'on' : 'off')
  soundIcon()
  enable(audio)
  sound('click')
}
$('screen').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch { $('screen').hidden = true }
}
document.addEventListener('fullscreenchange', () => {
  const full = document.fullscreenElement
  icon('screen', full ? 'contract' : 'expand', full ? 'Thoát toàn màn hình' : 'Toàn màn hình')
})
$('play').onclick = start
$('help').onclick = () => show('help')
$('pause').onclick = pause
$('action').onclick = () => mode === 'paused' ? resume() : start()
$('close').onclick = togglePanel
$('home').onclick = home
panel.oncancel = e => {
  e.preventDefault()
  togglePanel()
}
for (const action of ['jump', 'slide']) {
  $(action).onpointerdown = e => { e.preventDefault(); move(action) }
  $(action).onclick = e => { if (!e.detail) move(action) }
}

document.addEventListener('keydown', e => {
  if (e.altKey || e.metaKey || e.ctrlKey) return
  if (e.code === 'KeyP' && ['playing', 'paused'].includes(mode)) {
    if (!e.repeat) togglePanel()
    return
  }
  if (mode === 'playing' && e.code === 'Escape') {
    e.preventDefault()
    pause()
    return
  }
  if (mode !== 'playing' && e.target.closest('button')) return
  if (e.repeat) return
  if (mode === 'menu' && ['Space', 'Enter'].includes(e.code)) {
    e.preventDefault()
    start()
  } else if (mode === 'playing' && ['Space', 'ArrowUp', 'ArrowDown', 'KeyW', 'KeyS'].includes(e.code)) {
    e.preventDefault()
    move(['ArrowDown', 'KeyS'].includes(e.code) ? 'slide' : 'jump')
  }
})
const scene = $('scene')
scene.onpointerdown = e => {
  if (mode !== 'playing' || !e.isPrimary) return
  scene.setPointerCapture(e.pointerId)
  if (e.pointerType === 'mouse') move(e.button === 2 ? 'slide' : 'jump')
  else pointer = { id: e.pointerId, y: e.clientY }
}
scene.onpointermove = e => {
  if (pointer?.id !== e.pointerId || Math.abs(e.clientY - pointer.y) < 22) return
  move(e.clientY > pointer.y ? 'slide' : 'jump')
  pointer = null
}
scene.onpointerup = e => {
  if (pointer?.id === e.pointerId) move('jump')
  pointer = null
}
scene.onpointercancel = () => { pointer = null }
scene.oncontextmenu = e => e.preventDefault()
window.addEventListener('blur', pause)
window.addEventListener('pagehide', record)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { pause(); record() }
})
soundIcon()
record()
show('menu')
requestAnimationFrame(frame)
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => console.warn('Không thể lưu trò chơi ngoại tuyến.'))
}
