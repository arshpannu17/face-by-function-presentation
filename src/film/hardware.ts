import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js'

// Studio hardware modeled in Blender (blender/studio.py → blender/out/studio.glb → public/models/studio.json):
// the instrument base, the steel standoffs and the photo frame. The film starts
// with simple stand-in shapes and swaps these in once the file has loaded, so a
// slow or failed load never blocks the presentation.
export type Part = 'Base' | 'Standoff' | 'Frame'
type Parts = Record<Part, T.Object3D>

let request: Promise<Parts | null> | null = null
let reflections: T.Texture | null = null

// Metal needs something to reflect. A soft studio room, applied only to the
// hardware so the equation strokes keep their own look.
export function studioReflections(renderer: T.WebGLRenderer) {
  if (reflections) return
  const pmrem = new T.PMREMGenerator(renderer)
  reflections = pmrem.fromScene(new RoomEnvironment(), .04).texture
  pmrem.dispose()
}

function load(): Promise<Parts | null> {
  request ??= new GLTFLoader().loadAsync('./models/studio.json').then(gltf => {
    const parts = {} as Parts
    for (const name of ['Base', 'Standoff', 'Frame'] as Part[]) {
      const node = gltf.scene.getObjectByName(name)
      if (!node) return null
      node.position.set(0, 0, 0)
      node.traverse(o => {
        if (!(o instanceof T.Mesh)) return
        const m = o.material as T.MeshStandardMaterial
        m.envMapIntensity = .55
        // The light guide and azure rings glow; keep them in the film's range.
        if (m.emissiveIntensity > 1) m.emissiveIntensity = 1.6
      })
      parts[name] = node
    }
    return parts
  }).catch(() => null)
  return request
}

// Replace a group's stand-in meshes with a Blender part when it arrives.
export function mount(group: T.Object3D, part: Part, standIns: T.Object3D[], place?: (o: T.Object3D) => void) {
  void load().then(parts => {
    if (!parts) return
    const model = parts[part].clone()
    model.traverse(o => {
      if (o instanceof T.Mesh && reflections) {
        o.material = (o.material as T.MeshStandardMaterial).clone()
        o.material.envMap = reflections
      }
    })
    place?.(model)
    for (const s of standIns) s.visible = false
    for (const s of standIns) s.userData.replaced = true
    group.add(model)
  })
}
