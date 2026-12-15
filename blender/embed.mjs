// Turns each Blender export in blender/out/*.glb into self-contained glTF JSON
// (public/models/<name>.json), which hosts that only serve common web types
// can deliver. GLTFLoader reads either.  Usage: node blender/embed.mjs [name ...]
import {readFileSync,writeFileSync} from 'node:fs'
const names=process.argv.slice(2).length?process.argv.slice(2):['studio','finale']
for(const name of names){
  const glb=readFileSync(new URL(`./out/${name}.glb`,import.meta.url))
  const jsonLength=glb.readUInt32LE(12)
  const json=JSON.parse(glb.subarray(20,20+jsonLength).toString('utf8'))
  const binStart=20+jsonLength
  const bin=glb.subarray(binStart+8,binStart+8+glb.readUInt32LE(binStart))
  json.buffers=[{byteLength:bin.length,uri:'data:application/octet-stream;base64,'+bin.toString('base64')}]
  writeFileSync(new URL(`../public/models/${name}.json`,import.meta.url),JSON.stringify(json))
  console.log(name, bin.length, 'bytes')
}
