import type * as Rapier from '@dimforge/rapier3d-compat'

// Rapier rigid-body physics for the film's weighted moments. It loads in the
// background with the film; until it is ready (or if it fails) each actor
// keeps its original eased motion, so the deck never waits on it.
type R = typeof Rapier
let rapier: R | null = null
void import('@dimforge/rapier3d-compat').then(async m => {
  const R = (m as unknown as {default?: R}).default ?? m
  await R.init()
  rapier = R
}).catch(() => {})

export type Body = Rapier.RigidBody
export type Sim = {
  R: R
  world: Rapier.World
  step(seconds: number): void
  dispose(): void
}

// Fixed 1/120 s steps, at most 12 per frame, so a stall slows the motion
// instead of skipping it. Same inputs give the same fall on every run.
export function simulate(gravity: number): Sim | null {
  if (!rapier) return null
  const R = rapier
  const world = new R.World({x: 0, y: -gravity, z: 0})
  const dt = 1 / 120
  world.timestep = dt
  let banked = 0
  return {
    R, world,
    step(seconds) {
      banked = Math.min(banked + seconds, 12 * dt)
      while (banked >= dt) { world.step(); banked -= dt }
    },
    dispose() { world.free() },
  }
}
