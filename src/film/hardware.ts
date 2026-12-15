import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js'

// Hardware modeled in Blender, exported to blender/out/*.glb and embedded as
// public/models/*.json by blender/embed.mjs:
//   studio.json (blender/studio.py)  the instrument base, steel standoffs, photo frame
//   finale.json (blender/finale.py)  the end-of-proof seal and its plinth
// The film starts with simple stand-in shapes and swaps these in once the file
// has loaded, so a slow or failed load never blocks the presentation.
const files = {studio: ['Base', 'Standoff', 'Frame'], finale: ['Seal', 'Plinth']} as const
type File = keyof typeof files
export type Part = typeof files[File][number]
type Parts = Partial<Record<Part, T.Object3D>>

const requests: Partial<Record<File, Promise<Parts | null>>> = {}
let reflections: T.Texture | null = null

// Metal needs something to reflect. A soft studio room, applied only to the
// hardware so the equation strokes keep their own look.
export function studioReflections(renderer: T.WebGLRenderer) {
  if (reflections) return
  const pmrem = new T.PMREMGenerator(renderer)
  reflections = pmrem.fromScene(new RoomEnvironment(), .04).texture
  pmrem.dispose()
}

function load(file: File): Promise<Parts | null> {
  return requests[file] ??= new GLTFLoader().loadAsync(`./models/${file}.json`).then(gltf => {
    const parts: Parts = {}
    for (const name of files[file]) {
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
}

// Replace a group's stand-in meshes with a Blender part when it arrives.
export function mount(group: T.Object3D, part: Part, standIns: T.Object3D[], place?: (o: T.Object3D) => void) {
  // Without WebGL the flat projection draws the stand-ins, so keep them.
  if (!reflections) return
  const file = (Object.keys(files) as File[]).find(f => (files[f] as readonly string[]).includes(part))!
  void load(file).then(parts => {
    const source = parts?.[part]
    if (!source) return
    const model = source.clone()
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
