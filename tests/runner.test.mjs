import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Run, flight } from '../runner.js'

function simulate(run, seconds, beforeStep = () => {}) {
  const events = []
  for (let i = 0; i < Math.round(seconds * 120); i++) {
    beforeStep(run)
    run.step(1 / 120, (type, item) => events.push([type, item?.kind]))
  }
  return events
}

test('no input: all three hazards take one heart each, then the distance freezes', () => {
  const run = new Run(() => .5)
  const events = simulate(run, 10)
  assert.deepEqual(events.filter(([type]) => type === 'hit' || type === 'caught'), [
    ['hit', 'stump'], ['hit', 'ice'], ['caught', 'branch']
  ])
  const final = run.meters
  simulate(run, 2)
  assert.equal(run.meters, final)
  assert.equal(run.lives, 0)
})

test('no double jump, buffered jump on landing, fast drop into a slide', () => {
  const run = new Run()
  run.input('jump')
  simulate(run, flight / 2)
  assert.ok(run.jump > 180 && run.jump < 190)
  assert.equal(run.input('jump'), undefined)
  simulate(run, .38)
  run.input('jump')
  simulate(run, .1)
  assert.ok(run.jump > 0 && run.velocity > 0)
  run.input('slide')
  simulate(run, .16)
  assert.equal(run.jump, 0)
  assert.ok(run.slide > 0)
})

test('every 15 stars restores one missing heart without exceeding the cap', () => {
  const run = new Run()
  run.objects = []
  run.lives = 2
  for (let i = 0; i < 30; i++) run.star(30, 44)
  const events = simulate(run, .1)
  assert.equal(run.stars, 30)
  assert.equal(run.lives, 3)
  assert.equal(events.filter(([e]) => e === 'heal').length, 1)
})

test('all obstacles stay passable through maximum speed, including shortest gaps', () => {
  for (const value of [0, .42, .91]) {
    const run = new Run(() => value)
    const handled = new Set()
    simulate(run, 110, r => {
      const hazard = r.objects.find(o => o.kind !== 'star' && o.x > 0 && !handled.has(o))
      if (hazard && hazard.x / r.speed <= .42) {
        handled.add(hazard)
        r.input(hazard.kind === 'branch' ? 'slide' : 'jump')
      }
    })
    assert.equal(run.speed, 620)
    assert.equal(run.lives, 3)
    assert.ok(run.meters > 1500)
    assert.ok(run.stars > 200)
    assert.ok(run.objects.length < 60)
  }
})
