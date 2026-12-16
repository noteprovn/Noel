const canvas = document.querySelector('#scene')
const ctx = canvas.getContext('2d')
const { sin, cos, PI, min, max, random } = Math
let width, height, ground, player, scale
let particles = []
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const sheets = {}
const frames = [
  [12, 91, 494, 323], [529, 105, 464, 344], [1038, 108, 466, 325],
  [16, 587, 463, 354], [532, 544, 455, 342], [1021, 707, 499, 227]
]
const crops = {
  beast: [31, 49, 433, 406], stump: [519, 93, 494, 347], ice: [1084, 47, 411, 401],
  pine: [27, 492, 417, 517], star: [536, 573, 377, 350], branch: [984, 626, 539, 275]
}
const flakes = Array.from({ length: 225 }, () => ({
  x: random(), y: random(), speed: .25 + random(), phase: random() * PI * 2
}))

export function loadArt() {
  return Promise.all(['fox', 'items', 'valley'].map(name => {
    const image = new Image()
    image.src = 'art/' + name + '.webp'
    sheets[name] = image
    return image.decode()
  }))
}

function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight
  const ratio = min(2, window.devicePixelRatio || 1)
  canvas.width = w * ratio
  canvas.height = h * ratio
  scale = max(w / 1650, min(h / 685, w / 820))
  width = w / scale
  height = h / scale
  ground = height * (width < height ? .665 : .76)
  player = width * .255
  ctx.scale(scale * ratio, scale * ratio)
  ctx.imageSmoothingQuality = 'high'
}
resize()
window.addEventListener('resize', resize)

function sprite(name, x, y, w) {
  const rect = crops[name]
  const h = w * rect[3] / rect[2]
  ctx.drawImage(sheets.items, ...rect, x - w / 2, y - h, w, h)
}

function gradient(y, end, colors) {
  const fill = ctx.createLinearGradient(0, y, 0, end)
  colors.forEach((c, i) => fill.addColorStop(i / (colors.length - 1), c))
  return fill
}

function oval(x, y, w, h, color) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.ellipse(x, y, w, h, 0, 0, 2 * PI)
  ctx.fill()
}

function gleam(x, y, r, opacity) {
  ctx.save()
  ctx.translate(x, y)
  ctx.globalAlpha = opacity
  ctx.fillStyle = '#fffce1'
  ctx.beginPath()
  ctx.moveTo(0, -r)
  ctx.quadraticCurveTo(r * .09, -r * .07, r * .72, 0)
  ctx.quadraticCurveTo(r * .09, r * .07, 0, r)
  ctx.quadraticCurveTo(-r * .09, r * .07, -r * .72, 0)
  ctx.quadraticCurveTo(-r * .09, -r * .07, 0, -r)
  ctx.fill()
  ctx.restore()
}

function snow(t, running) {
  const count = min(flakes.length, Math.ceil(width * height / 6400))
  for (let i = 0; i < count; i++) {
    const f = flakes[i]
    const y = (f.y * height + t * 57 * f.speed) % (height + 20) - 10
    const drift = running ? -t * (73 + f.speed * 82) : t * 9
    const u = f.x + (drift + 22 * sin(f.phase + t * .9)) / width
    const x = (u - Math.floor(u)) * width
    const alpha = .43 + .26 * sin(f.phase + t * 1.55)
    if (i % 16 === 0) gleam(x, y, 7 * f.speed, alpha)
    else {
      ctx.globalAlpha = alpha
      oval(x, y, f.speed * 2.4, f.speed * 2.4, 'white')
    }
  }
  ctx.globalAlpha = 1
}

function landscape(travel) {
  const h = max(ground * 1.15, width * .46)
  const w = h * 2
  const y = ground - h * .875
  if (y > 0) {
    ctx.fillStyle = '#06184e'
    ctx.fillRect(0, 0, width, y + 1)
  }
  // Reflect alternate panoramas so the horizon joins continuously.
  const offset = travel * .045 % (2 * w)
  for (let i = 0; i < 4; i++) {
    const x = i * w - offset
    if (x >= width || x < -w) continue
    ctx.save()
    ctx.translate(x + (i % 2 ? w : 0), y)
    if (i % 2) ctx.scale(-1, 1)
    ctx.drawImage(sheets.valley, 0, 0, w + 1, h)
    ctx.restore()
  }
  // Hazy drifts and the deeper line of pines move more slowly than the trail.
  ctx.fillStyle = gradient(ground - 135, ground - 38, ['#b5ddff00', '#bfdeffc9'])
  ctx.fillRect(0, ground - 135, width, 150)
  ctx.globalAlpha = .8
  for (let i = 0; i < 4; i++) {
    const x = i * 644 - (travel * .32 + 65) % 644
    sprite('pine', x - 35, ground - 44, 119)
    sprite('pine', x + 48, ground - 40, 163)
    sprite('pine', x + 275, ground - 55, 78)
  }
  ctx.globalAlpha = 1
  ctx.fillStyle = gradient(ground - 68, ground + 7, ['#e4f7ff', '#91b5f6', '#f2fcff'])
  ctx.beginPath()
  ctx.moveTo(0, ground + 10)
  for (let x = 0; x <= width + 20; x += 20) {
    ctx.lineTo(x, ground - 40 + 10 * sin((x + travel * .47) / 86) + 9 * cos((x + travel * .47) / 64))
  }
  ctx.lineTo(width, ground + 10)
  ctx.fill()
  ctx.fillStyle = gradient(ground - 9, height, ['#f9fdff', '#ceeaff', '#92bcff', '#5886d8'])
  ctx.fillRect(0, ground - 9, width, height - ground + 9)
  for (let i = 0; i < 96; i++) {
    const f = flakes[i]
    const y = ground + f.y * (height - ground)
    const u = f.x - travel * (1 + f.y * .4) / width
    const x = width * (u - Math.floor(u))
    if (i % 6 === 0) gleam(x, y, 5 + 6 * f.speed, .8)
    else oval(x, y, 6 + 26 * f.speed, 1.4, i % 2 ? '#ffffff5c' : '#7a9fed35')
  }
  for (let i = 0; i < 7; i++) {
    const x = i * 330 - travel * 1.5 % 330
    oval(x, height + 12, 201, 31 + 8 * sin((x + travel * 1.5) / 210), '#a5ceff')
    oval(x, height + 19, 201, 35, '#d5efff')
  }
}

function shadow(x, radius, y = ground) {
  oval(x, y, radius, radius * .162, '#4774d238')
  oval(x, y, radius * .78, radius * .105, '#4976cf42')
}

function drawItem(o, t) {
  const x = player + o.x
  if (x < -160 || x > width + 160) return
  if (o.kind === 'star') {
    const y = ground - o.y + 3 * sin(t * 4 + o.x / 120)
    const w = 37 + 3 * sin(t * 5 + o.x / 90)
    const glow = ctx.createRadialGradient(x, y, 5, x, y, 35)
    glow.addColorStop(0, '#ffdb4dcc')
    glow.addColorStop(1, '#ffce2000')
    oval(x, y, 35, 35, glow)
    sprite('star', x, y + w * .47, w)
    gleam(x + 9, y - 10, 9, .5 + .5 * sin(t * 6))
  } else if (o.kind === 'branch') {
    shadow(x, 87)
    // A high bough on a pine at the back of the path.
    oval(x, ground - 63, 73, 11, '#d5ebff')
    sprite('pine', x, ground - 64, 226)
    sprite('branch', x, ground - 62, 221)
    ctx.save()
    ctx.translate(x, ground - 204 + sin(t * 6) * 5)
    ctx.lineWidth = 15
    ctx.lineCap = ctx.lineJoin = 'round'
    ctx.strokeStyle = '#993020'
    ctx.beginPath()
    ctx.moveTo(-19, -12)
    ctx.lineTo(0, 5)
    ctx.lineTo(19, -12)
    ctx.stroke()
    ctx.strokeStyle = '#fff799'
    ctx.lineWidth = 9
    ctx.stroke()
    ctx.restore()
  } else {
    const w = o.kind === 'ice' ? 99 : 119
    shadow(x, w * .59)
    sprite(o.kind, x, ground + 6, w)
  }
}

function drawActors(run) {
  const { time, travel, jump, lives, caught, slide, shield } = run
  const progress = min(1, caught * 2.25)
  const gap = min(player - 42, 203) - (3 - max(1, lives)) * min(36, (player - 155) * .36)
  const bx = player - gap * (1 - progress) - 24 * progress
  const size = 172 + 26 * progress
  shadow(bx, size / 2)
  ctx.save()
  ctx.translate(bx, ground - size * .46 - 5 * Math.abs(sin(travel / 45)))
  ctx.rotate(.15 * sin(travel / 53))
  sprite('beast', 0, size * .47, size)
  ctx.restore()

  const sliding = slide > 0 && jump === 0
  const cycle = Math.floor(travel / 32) % 4
  const frame = sliding ? 5 : jump ? (run.velocity > 0 ? 4 : 0) : cycle
  const pose = frames[frame]
  const w = [153, 145, 140, 143, 142, 157][frame]
  const h = w * pose[3] / pose[2]
  const bounce = jump || sliding ? 0 : [9, 0, 4, 1][frame]
  const y = ground - jump - bounce + 3
  shadow(player - 8, 64 - jump * .14)
  ctx.save()
  if (shield && lives) ctx.globalAlpha = .7 + .3 * cos(shield * 33)
  ctx.translate(player - 20, y - h / 2)
  if (caught) ctx.rotate(progress * .7)
  ctx.drawImage(sheets.fox, ...pose, -w / 2, -h / 2, w, h)
  ctx.restore()
}

export function effect(type, run, item) {
  const gold = type === 'star' || type === 'heal'
  const hit = type === 'hit' || type === 'caught'
  const count = hit ? 36 : gold ? 9 : type === 'trail' ? 2 : 14
  for (let i = 0; i < count; i++) {
    const x = gold ? item.x : hit ? 0 : -32
    const y = gold ? item.y : hit ? run.jump + 50 : 0
    particles.push({
      x, y, born: run.time, gold, life: .27 + random() * .32,
      dx: (random() - (hit || gold ? .5 : 1)) * 360,
      dy: 50 + random() * (hit ? 360 : 169), r: 2 + random() * 7
    })
  }
  if (type === 'heal') particles.push({ born: run.time, life: .95, heal: true })
}

export function render(run, time) {
  ctx.clearRect(0, 0, width, height)
  if (!run) {
    particles.length = 0
    if (!reduced.matches) snow(time, false)
    return
  }
  const t = run.time
  landscape(run.travel)
  for (const item of run.objects) drawItem(item, t)
  drawActors(run)
  particles = particles.filter(p => t - p.born < p.life)
  for (const p of particles) {
    const age = t - p.born
    const alpha = 1 - age / p.life
    if (p.heal) {
      ctx.fillStyle = '#ff2852'
      ctx.font = '800 43px Baloo, sans-serif'
      ctx.fillText('+1 ♥', player - 40, ground - 150 - age * 70)
      continue
    }
    const x = player + p.x + p.dx * age
    const y = ground - p.y - p.dy * age + 350 * age ** 2
    if (p.gold) gleam(x, y, p.r * 1.5, alpha)
    else {
      ctx.globalAlpha = alpha
      oval(x, y, p.r, p.r, '#fff')
      ctx.globalAlpha = 1
    }
  }
  if (!reduced.matches) snow(t, true)
  if (run.shield > .83) {
    ctx.globalAlpha = (run.shield - .83) * .9
    ctx.fillStyle = '#ff3652'
    ctx.fillRect(0, 0, width, height)
    ctx.globalAlpha = 1
  }
}
