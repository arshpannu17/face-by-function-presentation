// Turns blender/out/studio.glb into self-contained glTF JSON (public/models/studio.json),
// which hosts that only serve common web types can deliver. GLTFLoader reads either.
import {readFileSync,writeFileSync} from 'node:fs'
const glb=readFileSync(new URL('./out/studio.glb',import.meta.url))
const jsonLength=glb.readUInt32LE(12)
const json=JSON.parse(glb.subarray(20,20+jsonLength).toString('utf8'))
const binStart=20+jsonLength
const bin=glb.subarray(binStart+8,binStart+8+glb.readUInt32LE(binStart))
json.buffers=[{byteLength:bin.length,uri:'data:application/octet-stream;base64,'+bin.toString('base64')}]
writeFileSync(new URL('../public/models/studio.json',import.meta.url),JSON.stringify(json))
