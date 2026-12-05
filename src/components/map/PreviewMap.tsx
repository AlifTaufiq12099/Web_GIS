import { useMemo } from 'react'
import { CircleMarker, MapContainer, Polygon, Polyline, TileLayer } from 'react-leaflet'
import {
  CATEGORY_META,
  WI_CLASS_META,
  getAreaLatLngs,
  getDataBounds,
  getFeatureLatLng,
  getLineLatLngs,
  type SurveyAreaFeature,
  type SurveyFeature,
  type SurveyLineFeature,
  type WalkabilityClass,
} from '../../data/survey'

interface PreviewMapProps {
  features: SurveyFeature[]
  lines?: SurveyLineFeature[]
  areas?: SurveyAreaFeature[]
  className?: string
}

function classColor(kelas: WalkabilityClass | '') {
  return kelas ? WI_CLASS_META[kelas].color : '#475569'
}

export function PreviewMap({ features, lines = [], areas = [], className = '' }: PreviewMapProps) {
  const bounds = useMemo(
    () => getDataBounds(features, lines, areas),
    [features, lines, areas],
  )

  return (
    <MapContainer
      center={[0.5075, 101.448]}
      zoom={13}
      bounds={bounds ?? undefined}
      boundsOptions={{ padding: [28, 28] }}
      zoomControl={false}
      attributionControl={false}
      dragging={false}
      touchZoom={false}
      scrollWheelZoom={false}
      doubleClickZoom={false}
      boxZoom={false}
      keyboard={false}
      className={`h-full w-full ${className}`}
    >
      <TileLayer
        url="https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}"
        maxZoom={16}
      />
      <TileLayer
        url="https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}"
        maxZoom={16}
      />
      {areas.map((area) => {
        const color = classColor(area.properties.kelas)
        return (
          <Polygon
            key={area.properties.kode}
            positions={getAreaLatLngs(area)}
            pathOptions={{
              color,
              weight: 1.5,
              opacity: 0.85,
              dashArray: '5 6',
              fillColor: color,
              fillOpacity: 0.2,
              interactive: false,
            }}
          />
        )
      })}
      {lines.map((line) => (
        <Polyline
          key={line.properties.id}
          positions={getLineLatLngs(line)}
          pathOptions={{
            color: classColor(line.properties.kelasWi),
            weight: 4,
            opacity: 0.9,
            lineCap: 'round',
            lineJoin: 'round',
            interactive: false,
          }}
        />
      ))}
      {features.map((feature) => {
        const [lat, lng] = getFeatureLatLng(feature)
        const meta = CATEGORY_META[feature.properties.category]
        return (
          <CircleMarker
            key={feature.properties.id}
            center={[lat, lng]}
            radius={5}
            pathOptions={{
              color: '#ffffff',
              weight: 1.5,
              fillColor: meta.color,
              fillOpacity: 0.95,
              interactive: false,
            }}
          />
        )
      })}
    </MapContainer>
  )
}
