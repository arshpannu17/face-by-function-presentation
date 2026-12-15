import type { Accessory, Hair, Values } from '../editor/controls'

export const project = {
  members: ['Yash Kareer', 'Arsh Pannu'],
  course: 'AP Calculus AB/BC',
  url: 'https://face-by-function.vercel.app/',
  photo: './reference.webp',
  screenshot: './portrait.png',
}
export type Design = { hair: Hair, items: Accessory[], settings: Partial<Values> }
export const hero: Design = {
  hair:'Straight', items:['Glasses'], settings:{mouthWidth:3, smile:0.45},
}
// Approximation for the layered reveal. The comparison uses the original capture.
export const referenceDesign:Design = {
  hair:'Straight',items:['Mustache'],settings:{faceWidth:8.4,faceHeight:9.54,
    mouthWidth:2.34,smile:.51,size:1.13,spacing:1.55,earSize:.94,thickness:2}
}
export const gallery: Design[] = [
  {hair:'Spiky', items:[], settings:{faceWidth:8.8,smile:-0.38,thickness:5,size:.84}},
  {hair:'Long Waves',items:[],settings:{faceWidth:7.5,smile:.25,size:1.2,thickness:2}},
  hero,
  {hair:'Curly',items:['Mustache','Beard'],settings:{faceWidth:8.7,smile:.12,spacing:1.75,browSpacing:1.75}},
  {hair:'Long Straight',items:['Glasses'],settings:{faceHeight:11,smile:.56,size:1.18,thickness:1}},
]
export const sections = ['Opening','Problem and motivation','Reference','Derivatives','Area and limits','Findings']
// Scene, section, manual cues, target seconds. The demonstration is external.
export const script = [
  ['title',0,1,10],
  ['motivation',1,1,45],
  ['photo',2,1,6], ['layers',2,1,11], ['compare',2,1,9], ['website',2,1,4],
  ['mouth',3,3,30], ['target',3,3,25], ['lid',3,3,35],
  ['bounds',4,3,15], ['gap',4,3,20], ['area',4,3,30], ['scale',4,3,25],
  ['findings',5,2,20], ['significance',5,1,12], ['limitations',5,1,13], ['exit',5,1,10],
] as const
export type Scene = typeof script[number][0]
export const frames = script.flatMap(([scene,section,steps]) =>
  Array.from({length:steps}, (_,step)=>({scene,section,step,steps})))
export type Frame = typeof frames[number]
