import { hexDistance, TRAIT_TYPES, type TraitTypeId } from './traitTypes'

/**
 * 16進カラーを RGBA 文字列に変換する
 */
export function hexToRgba(hex: string, alpha: number): string {
  const h = hex.replace('#', '')
  const r = parseInt(h.substring(0, 2), 16)
  const g = parseInt(h.substring(2, 4), 16)
  const b = parseInt(h.substring(4, 6), 16)
  return `rgba(${r},${g},${b},${alpha})`
}

/**
 * 距離に応じて彩度を下げた色を返す（CSS filter ではなく HSL 変換で処理）
 * distance 0 → 彩度100%
 * distance 1 → 彩度80%
 * distance 2 → 彩度50%
 * distance 3 → 彩度20%
 */
export function applyAffinityDesaturation(hex: string, distance: 0 | 1 | 2 | 3): string {
  const saturationMap: Record<0 | 1 | 2 | 3, number> = {
    0: 1.0,
    1: 0.8,
    2: 0.5,
    3: 0.2,
  }

  const satFactor = saturationMap[distance]

  // hex → RGB → HSL → desaturate → RGB → hex
  const h = hex.replace('#', '')
  let r = parseInt(h.substring(0, 2), 16) / 255
  let g = parseInt(h.substring(2, 4), 16) / 255
  let b = parseInt(h.substring(4, 6), 16) / 255

  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const delta = max - min

  let hue = 0
  let sat = 0
  const light = (max + min) / 2

  if (delta !== 0) {
    sat = delta / (1 - Math.abs(2 * light - 1))
    switch (max) {
      case r:
        hue = ((g - b) / delta) % 6
        break
      case g:
        hue = (b - r) / delta + 2
        break
      default:
        hue = (r - g) / delta + 4
    }
    hue = Math.round(hue * 60)
    if (hue < 0) hue += 360
  }

  // 彩度を係数で縮小
  const newSat = sat * satFactor

  // HSL → RGB 変換
  const c = (1 - Math.abs(2 * light - 1)) * newSat
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1))
  const m = light - c / 2

  let rr = 0
  let gg = 0
  let bb = 0

  if (hue < 60) {
    rr = c; gg = x; bb = 0
  } else if (hue < 120) {
    rr = x; gg = c; bb = 0
  } else if (hue < 180) {
    rr = 0; gg = c; bb = x
  } else if (hue < 240) {
    rr = 0; gg = x; bb = c
  } else if (hue < 300) {
    rr = x; gg = 0; bb = c
  } else {
    rr = c; gg = 0; bb = x
  }

  const toHex = (v: number) =>
    Math.round((v + m) * 255)
      .toString(16)
      .padStart(2, '0')

  return `#${toHex(rr)}${toHex(gg)}${toHex(bb)}`
}

const DEFAULT_COLOR = '#6366f1'
const DEFAULT_GLOW = 'rgba(99,102,241,0.4)'

/**
 * ノードの表示色を計算する
 * userType が null の場合はデフォルト色を返す
 */
export function getNodeDisplayColor(
  nodeTraitType: TraitTypeId | undefined,
  userPrimaryType: TraitTypeId | null,
): {
  color: string
  glowColor: string
  glowIntensity: number
  affinityDistance: 0 | 1 | 2 | 3
} {
  // ユーザータイプ未設定 or ノードのタイプ未設定 → デフォルト
  if (!userPrimaryType || !nodeTraitType) {
    return {
      color: DEFAULT_COLOR,
      glowColor: DEFAULT_GLOW,
      glowIntensity: 0.5,
      affinityDistance: 0,
    }
  }

  const distance = hexDistance(userPrimaryType, nodeTraitType)
  const baseColor = TRAIT_TYPES[nodeTraitType].color
  const color = applyAffinityDesaturation(baseColor, distance)

  const glowAlphaMap: Record<0 | 1 | 2 | 3, number> = {
    0: 0.6,
    1: 0.4,
    2: 0.2,
    3: 0,
  }

  const glowIntensityMap: Record<0 | 1 | 2 | 3, number> = {
    0: 1.0,
    1: 0.7,
    2: 0.35,
    3: 0,
  }

  return {
    color,
    glowColor: hexToRgba(color, glowAlphaMap[distance]),
    glowIntensity: glowIntensityMap[distance],
    affinityDistance: distance,
  }
}
