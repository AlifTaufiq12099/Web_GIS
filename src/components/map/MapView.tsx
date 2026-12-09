import { useEffect } from 'react'
import L from 'leaflet'
import {
  MapContainer,
  Marker,
  Polygon,
  Polyline,
  Popup,
  ScaleControl,
  TileLayer,
  Tooltip,
  useMap,
  useMapEvents,
} from 'react-leaflet'
import {
  CATEGORY_META,
  CONDITION_META,
  WI_CLASS_META,
  assetUrl,
  combineBounds,
  formatCoordinate,
  formatCoordinateDetail,
  getAreaBounds,
  getAreaCenter,
  getAreaLatLngs,
  getBounds,
  getFeatureLatLng,
  getLineBounds,
  getLineLatLngs,
  type ConditionKey,
  type SurveyAreaFeature,
  type SurveyFeature,
  type SurveyLineFeature,
  type WalkabilityClass,
} from '../../data/survey'
import { BASEMAPS, type BasemapKey } from './basemaps'
import { createAreaLabel, createSurveyIcon } from './leafletIcons'

type Bounds = [[number, number], [number, number]]

interface MapViewProps {
  features: SurveyFeature[]
  lines?: SurveyLineFeature[]
  areas?: SurveyAreaFeature[]
  basemap: BasemapKey
  selectedId?: string | null
  selectedLineId?: string | null
  selectedAreaKode?: string | null
  focusId?: string | null
  showWi?: boolean
  showBoundaries?: boolean
  onSelectPoint: (feature: SurveyFeature) => void
  onSelectLine: (line: SurveyLineFeature) => void
  onSelectArea: (area: SurveyAreaFeature) => void
  onMapReady: (map: L.Map) => void
}

function classColor(kelas: WalkabilityClass | '') {
  return kelas ? WI_CLASS_META[kelas].color : '#475569'
}

function MapObserver({ onMapReady }: Pick<MapViewProps, 'onMapReady'>) {
  const map = useMap()

  useEffect(() => {
    onMapReady(map)
    const timer = window.setTimeout(() => map.invalidateSize(), 80)
    return () => window.clearTimeout(timer)
  }, [map, onMapReady])

  useMapEvents({
    mousemove(event) {
      const label = document.getElementById('map-cursor-label')
      if (label) label.textContent = `${formatCoordinate(event.latlng.lat, event.latlng.lng)} (WGS 84)`
    },
    mouseout() {
      const label = document.getElementById('map-cursor-label')
      if (label) label.textContent = 'Arahkan kursor ke peta (WGS 84)'
    },
  })

  return null
}

function FocusController({
  focusId,
  features,
}: {
  focusId?: string | null
  features: SurveyFeature[]
}) {
  const map = useMap()

  useEffect(() => {
    if (!focusId) return
    const feature = features.find((item) => item.properties.id === focusId)
    if (!feature) return
    map.flyTo(getFeatureLatLng(feature), Math.max(map.getZoom(), 16), { duration: 1.1 })
  }, [focusId, features, map])

  return null
}

export function MapView({
  features,
  lines = [],
  areas = [],
  basemap,
  selectedId,
  selectedLineId,
  selectedAreaKode,
  focusId,
  showWi = true,
  showBoundaries = true,
  onSelectPoint,
  onSelectLine,
  onSelectArea,
  onMapReady,
}: MapViewProps) {
  const basemapDefinition = BASEMAPS[basemap]
  let surveyBounds: Bounds | null = null
  for (const area of areas) surveyBounds = combineBounds(surveyBounds, getAreaBounds(area))
  for (const line of lines) surveyBounds = combineBounds(surveyBounds, getLineBounds(line))
  const initialBounds: Bounds | null = surveyBounds ?? getBounds(features)

  return (
    <MapContainer
      center={[0.5205, 101.4485]}
      zoom={15}
      bounds={initialBounds ?? undefined}
      boundsOptions={{ padding: [28, 28], maxZoom: 15 }}
      zoomControl={false}
      scrollWheelZoom
      className="h-full w-full"
    >
      <TileLayer
        key={basemap}
        url={basemapDefinition.url}
        attribution={basemapDefinition.attribution}
        maxZoom={basemapDefinition.maxZoom}
        subdomains={basemapDefinition.subdomains ?? 'abc'}
      />
      {basemapDefinition.labelsUrl && (
        <TileLayer
          key={`${basemap}-labels`}
          url={basemapDefinition.labelsUrl}
          maxZoom={basemapDefinition.maxZoom}
        />
      )}

      <ScaleControl position="bottomleft" imperial={false} />
      <MapObserver onMapReady={onMapReady} />
      <FocusController focusId={focusId} features={features} />

      {showWi &&
        areas.map((area) => {
          const color = classColor(area.properties.kelas)
          const active = area.properties.kode === selectedAreaKode
          return (
            <Polygon
              key={`area-${area.properties.kode}`}
              positions={getAreaLatLngs(area)}
              pathOptions={{
                color,
                weight: 1,
                opacity: 0.45,
                fillColor: color,
                fillOpacity: active ? 0.34 : 0.18,
              }}
              eventHandlers={{ click: () => onSelectArea(area) }}
            >
              <Tooltip sticky className="gs-tooltip">
                <span className="font-semibold">
                  {area.properties.kode} — {area.properties.name}
                </span>
                <span className="mt-0.5 block font-label-telemetry text-[9px] opacity-70">
                  WI {area.properties.nilaiWi} · {area.properties.kelas} · {area.properties.jumlahFas} fasilitas
                </span>
              </Tooltip>
            </Polygon>
          )
        })}

      {showBoundaries &&
        areas.map((area) => {
          const color = classColor(area.properties.kelas)
          return (
            <Polygon
              key={`area-border-${area.properties.kode}`}
              positions={getAreaLatLngs(area)}
              pathOptions={{
                color,
                weight: 2,
                opacity: 0.9,
                dashArray: '6 7',
                fill: false,
                interactive: false,
              }}
            />
          )
        })}

      {(showWi || showBoundaries) &&
        areas.map((area) => (
          <Marker
            key={`area-label-${area.properties.kode}`}
            position={getAreaCenter(area)}
            icon={createAreaLabel(area.properties.kode, area.properties.kelas, area.properties.kode === selectedAreaKode)}
            eventHandlers={{ click: () => onSelectArea(area) }}
            zIndexOffset={-200}
          >
            <Tooltip direction="top" offset={[0, -8]} className="gs-tooltip">
              <span className="font-semibold">{area.properties.name}</span>
              <span className="mt-0.5 block font-label-telemetry text-[9px] opacity-70">
                Walkability Index {area.properties.nilaiWi} · {area.properties.kelas}
              </span>
            </Tooltip>
          </Marker>
        ))}

      {lines.map((line) => {
        const color = classColor(line.properties.kelasWi)
        const active = line.properties.id === selectedLineId
        return (
          <Polyline
            key={line.properties.id}
            positions={getLineLatLngs(line)}
            pathOptions={{
              color,
              weight: active ? 8 : 5,
              opacity: active ? 1 : 0.88,
              lineCap: 'round',
              lineJoin: 'round',
            }}
            eventHandlers={{ click: () => onSelectLine(line) }}
          >
            <Tooltip sticky className="gs-tooltip">
              <span className="font-semibold">{line.properties.name}</span>
              <span className="mt-0.5 block font-label-telemetry text-[9px] opacity-70">
                {line.properties.id} · {line.properties.kawasan} · {line.properties.kondisi}
              </span>
            </Tooltip>
          </Polyline>
        )
      })}

      {features.map((feature) => {
        const [lat, lng] = getFeatureLatLng(feature)
        const active = feature.properties.id === selectedId
        const catMeta = CATEGORY_META[feature.properties.category]
        const condMeta = CONDITION_META[feature.properties.kondisi as ConditionKey] ?? CONDITION_META['Belum dinilai']
        const wiMeta = feature.properties.kelasWi ? WI_CLASS_META[feature.properties.kelasWi] : null
        return (
          <Marker
            key={feature.properties.id}
            position={[lat, lng]}
            icon={createSurveyIcon(
              feature.properties.category,
              active,
              feature.properties.kondisi as ConditionKey,
            )}
            keyboard
            title={feature.properties.name}
            zIndexOffset={active ? 1000 : 0}
          >
            <Tooltip direction="top" offset={[0, -34]} opacity={1} className="gs-tooltip">
              <span className="font-semibold">{feature.properties.name}</span>
              <span className="mt-0.5 block font-label-telemetry text-[9px] opacity-70">
                {feature.properties.id} · {feature.properties.categoryLabel} · {feature.properties.kondisi}
              </span>
            </Tooltip>
            <Popup className="gs-popup" offset={[0, -28]} maxWidth={250} minWidth={210}>
              <div className="space-y-1.5 font-body-sm text-on-surface">
                {(feature.properties.thumb || feature.properties.photo) && (
                  <img
                    src={assetUrl(feature.properties.thumb || feature.properties.photo)}
                    alt={feature.properties.name}
                    className="h-24 w-full rounded-md object-cover"
                    loading="lazy"
                  />
                )}
                <div>
                  <span className="block font-label-telemetry text-[9px] uppercase tracking-wider text-on-surface-variant">
                    {feature.properties.id} · {feature.properties.kawasan}
                  </span>
                  <strong className="block font-headline-sm text-[12px] leading-snug text-on-surface">
                    {feature.properties.name}
                  </strong>
                </div>
                <div className="flex flex-wrap items-center gap-1">
                  <span
                    className="rounded px-1.5 py-0.5 font-label-telemetry text-[9px] font-semibold"
                    style={{ color: catMeta.color, backgroundColor: catMeta.tint }}
                  >
                    {catMeta.short}
                  </span>
                  <span
                    className="rounded px-1.5 py-0.5 font-label-telemetry text-[9px] font-semibold"
                    style={{ color: condMeta.color, backgroundColor: condMeta.tint }}
                  >
                    {condMeta.label}
                  </span>
                  {wiMeta && (
                    <span
                      className="rounded px-1.5 py-0.5 font-label-telemetry text-[9px] font-semibold"
                      style={{ color: wiMeta.color, backgroundColor: wiMeta.tint }}
                    >
                      WI {feature.properties.nilaiWi}
                    </span>
                  )}
                </div>
                <div className="font-label-telemetry text-[9px] text-on-surface-variant">
                  {formatCoordinateDetail(lat, lng)}
                </div>
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation()
                    onSelectPoint(feature)
                  }}
                  className="mt-1 flex w-full items-center justify-center gap-1 rounded-lg bg-primary px-2.5 py-1.5 font-body-sm text-[11px] font-semibold text-on-primary transition-colors hover:bg-primary-container"
                >
                  <span>Selengkapnya</span>
                  <span aria-hidden="true">→</span>
                </button>
              </div>
            </Popup>
          </Marker>
        )
      })}
    </MapContainer>
  )
}
