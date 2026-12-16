// Coordinates are in world units, relative to the runner's feet.
// x decreases towards the player. y is positive upwards.
export const flight = 0.88
const gravity = 1920
const jumpSpeed = gravity * flight / 2
const hazards = {
  stump: { width: 64, height: 64 },
  ice: { width: 62, height: 79 },
  branch: { width: 142, clearance: 66 }
}

export class Run {
  constructor(random = Math.random) {
    this.random = random
    this.travel = this.time = this.stars = this.rows = 0
    this.jump = this.velocity = this.slide = this.shield = 0
    this.buffer = this.caught = 0
    this.lives = 3
    this.next = 1110
    this.objects = []
    for (let x = 350; x <= 600; x += 62) this.star(x, 46)
    this.generate()
  }

  get speed() { return Math.min(620, 370 + this.travel * .008) }
  get meters() { return Math.floor(this.travel / 35) }

  star(x, y) {
    this.objects.push({ kind: 'star', x, y })
  }

  generate() {
    while (this.next < 2050) {
      const x = this.next
      const kind = ['stump', 'ice', 'branch'][this.rows] ??
        (this.random() < .33 ? 'branch' : this.random() < .5 ? 'stump' : 'ice')
      this.objects.push({ kind, x })
      // Place the stars on the intended trajectory, including at higher speeds.
      const speed = Math.min(620, this.speed + x * .008)
      for (let i = -2; i <= 2; i++) {
        if (kind === 'branch') this.star(x + i * 58, 29)
        else this.star(x + i * speed * .115, 218 - 14 * i * i)
      }
      this.rows++
      const interval = Math.max(1.32, 1.95 - this.rows * .018) + this.random() * .4
      this.next += speed * interval
      if (interval > 1.8) {
        for (let i = -1; i <= 1; i++) this.star((x + this.next) / 2 + i * 58, 44)
      }
    }
  }

  input(action) {
    if (!this.lives) return
    if (action === 'jump') {
      if (this.jump > 0) {
        if (this.velocity < 0) this.buffer = .12
        return
      }
      this.slide = 0
      this.velocity = jumpSpeed
      this.buffer = 0
      return 'jump'
    }
    this.buffer = 0
    if (this.jump > 0) this.velocity = Math.min(-850, this.velocity)
    this.slide = .83
    return 'slide'
  }

  step(dt, emit) {
    this.time += dt
    if (this.lives === 0) {
      this.caught += dt
      return
    }
    const dx = this.speed * dt
    this.travel += dx
    this.next -= dx
    this.shield = Math.max(0, this.shield - dt)
    this.slide = Math.max(0, this.slide - dt)
    this.buffer = Math.max(0, this.buffer - dt)
    if (this.jump > 0 || this.velocity > 0) {
      this.jump += (this.velocity - gravity * dt / 2) * dt
      this.velocity -= gravity * dt
      if (this.jump <= 0) {
        this.jump = this.velocity = 0
        emit('land')
        if (this.buffer) emit(this.input('jump'))
      }
    }

    for (const item of this.objects) {
      item.x -= dx
      if (item.kind === 'star') {
        const center = this.jump + (this.slide ? 25 : 48)
        if (Math.abs(item.x) < 49 && Math.abs(center - item.y) < 58) {
          item.gone = true
          this.stars++
          if (this.stars % 15 === 0 && this.lives < 3) {
            this.lives++
            emit('heal', item)
          } else emit('star', item)
        }
        continue
      }
      if (this.shield || item.hit) continue
      const hazard = hazards[item.kind]
      const overlaps = Math.abs(item.x) < hazard.width / 2 + 26
      const collision = item.kind === 'branch'
        ? this.jump + (this.slide ? 48 : 85) > hazard.clearance
        : this.jump < hazard.height
      if (overlaps && collision) {
        item.hit = true
        this.shield = 1.1
        this.lives--
        emit(this.lives ? 'hit' : 'caught', item)
        if (!this.lives) break
      }
    }
    this.objects = this.objects.filter(o => !o.gone && o.x > -800)
    this.generate()
  }
}
