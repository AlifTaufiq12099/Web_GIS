import L from 'leaflet'
import { CATEGORY_META, WI_CLASS_META, type CategoryKey, type ConditionKey, type WalkabilityClass } from '../../data/survey'

export function createSurveyIcon(
  category: CategoryKey,
  active = false,
  condition?: ConditionKey,
): L.DivIcon {
  const meta = CATEGORY_META[category]
  const markerGlyph = meta.image
    ? `<img class="gs-marker__img" src="${meta.image}" alt="" />`
    : `<span class="material-symbols-outlined">${meta.icon}</span>`
  const badge =
    condition === 'Tidak Layak'
      ? `<span class="gs-marker__badge" style="--badge-color:#dc2626"></span>`
      : condition === 'Belum dinilai'
        ? `<span class="gs-marker__badge" style="--badge-color:#94a3b8"></span>`
        : ''
  return L.divIcon({
    className: 'gs-marker-wrap',
    html: `<div class="gs-marker${active ? ' gs-marker--active' : ''}" style="--marker-color:${meta.color}">
      <div class="gs-marker__pin">${markerGlyph}${badge}</div>
    </div>`,
    iconSize: [36, 44],
    iconAnchor: [18, 40],
    tooltipAnchor: [0, -34],
  })
}

export function createAreaLabel(kode: string, kelas: WalkabilityClass | '', active = false): L.DivIcon {
  const color = kelas ? WI_CLASS_META[kelas].color : '#475569'
  return L.divIcon({
    className: 'gs-area-label-wrap',
    html: `<span class="gs-area-label${active ? ' gs-area-label--active' : ''}" style="--area-color:${color}">${kode}</span>`,
    iconSize: [40, 22],
    iconAnchor: [20, 11],
  })
}
