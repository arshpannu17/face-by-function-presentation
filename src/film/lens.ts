import * as T from 'three'
import {BlendFunction, BloomEffect, EffectComposer, EffectPass, NoiseEffect, RenderPass, VignetteEffect} from 'postprocessing'

// The film's lens: bloom so the equation strokes and the light guide glow,
// a whisper of grain and a vignette. WebGL only; the projection fallback draws
// directly. No depth of field: the strokes are transparent and write no depth,
// so it would blur the very curves the audience is meant to read.
export function lens(renderer: T.WebGLRenderer, scene: T.Scene, camera: T.PerspectiveCamera) {
  const composer = new EffectComposer(renderer, {frameBufferType: T.HalfFloatType})
  composer.addPass(new RenderPass(scene, camera))
  const bloom = new BloomEffect({
    mipmapBlur: true, intensity: .95, radius: .68,
    luminanceThreshold: .3, luminanceSmoothing: .25,
  })
  const grain = new NoiseEffect({blendFunction: BlendFunction.SOFT_LIGHT, premultiply: false})
  grain.blendMode.opacity.value = .06
  const vignette = new VignetteEffect({darkness: .45, offset: .34})
  composer.addPass(new EffectPass(camera, bloom, grain, vignette))
  let on = true
  return {
    render() {
      if (on) composer.render()
      else renderer.render(scene, camera)
    },
    setSize(w: number, h: number) { composer.setSize(w, h, false) },
    // Slow machine: render without the lens before lowering the resolution.
    lower() { if (on) { on = false; return true } return false },
    dispose() { composer.dispose() },
  }
}
