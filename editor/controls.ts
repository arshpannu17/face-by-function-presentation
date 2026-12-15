export const groups = ['Face', 'Eyes', 'Eyebrows', 'Nose', 'Mouth', 'Ears', 'Hair', 'Accessories'] as const
export type Group = typeof groups[number]

function slider(group: Group, label: string, initial: number, min: number, max: number, step = 0.01) {
  return { group, label, initial, min, max, step }
}

export const sliders = {
  faceWidth: slider('Face', 'Width', 8, 7.2, 10, 0.02),
  faceHeight: slider('Face', 'Height', 10, 9, 12, 0.02),
  size: slider('Eyes', 'Size', 1, 0.75, 1.25),
  spacing: slider('Eyes', 'Spacing', 1.55, 1.25, 1.8),
  thickness: slider('Eyebrows', 'Thickness', 3, 1, 5, 1),
  browSpacing: slider('Eyebrows', 'Spacing', 1.55, 1.25, 1.8),
  noseWidth: slider('Nose', 'Width', 0.9, 0.6, 1.4, 0.02),
  noseHeight: slider('Nose', 'Height', 1.35, 0.8, 1.6),
  mouthWidth: slider('Mouth', 'Width', 2.7, 1.7, 3.6, 0.02),
  smile: slider('Mouth', 'Smile / Frown', 0.3, -0.65, 0.65),
  vertical: slider('Mouth', 'Vertical Position', 0, -0.45, 0.45),
  earSize: slider('Ears', 'Size', 0.75, 0.45, 0.95),
  earPosition: slider('Ears', 'Position', 0, -0.7, 0.7),
}
export type Key = keyof typeof sliders
export type Values = Record<Key, number>
export const keys = Object.keys(sliders) as Key[]
export const defaults = Object.fromEntries(keys.map(key => [key, sliders[key].initial])) as Values

export const hairstyles = ['Straight', 'Curly', 'Spiky', 'Long Straight', 'Long Waves'] as const
export const items = ['Glasses', 'Hat', 'Mustache', 'Beard'] as const
export type Hair = typeof hairstyles[number]
export type Accessory = typeof items[number]
