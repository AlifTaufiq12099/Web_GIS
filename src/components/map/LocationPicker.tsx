import { useEffect } from 'react'
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet'
import { BASEMAPS } from './basemaps'
import { createSurveyIcon } from './leafletIcons'
import type { CategoryKey } from '../../data/survey'

interface LocationPickerProps {
  latitude: number | null
  longitude: number | null
  category: CategoryKey
  onChange: (latitude: number, longitude: number) => void
}

function ClickCatcher({ onChange }: Pick<LocationPickerProps, 'onChange'>) {
  useMapEvents({
    click(event) {
      onChange(event.latlng.lat, event.latlng.lng)
    },
  })
  return null
}

function Recenter({ latitude, longitude }: { latitude: number; longitude: number }) {
  const map = useMap()

  useEffect(() => {
    const point: [number, number] = [latitude, longitude]
    if (!map.getBounds().contains(point)) {
      map.flyTo(point, Math.max(map.getZoom(), 16), { duration: 0.7 })
    }
  }, [latitude, longitude, map])

  return null
}

export function LocationPicker({ latitude, longitude, category, onChange }: LocationPickerProps) {
  const hasPoint = latitude != null && longitude != null
  const center: [number, number] = hasPoint ? [latitude, longitude] : [0.5075, 101.448]
  const basemap = BASEMAPS.light

  return (
    <div className="relative h-[280px] w-full overflow-hidden rounded-xl border border-surface-container-high">
      <MapContainer
        center={center}
        zoom={hasPoint ? 16 : 13}
        scrollWheelZoom
        className="h-full w-full"
      >
        <TileLayer
          url={basemap.url}
          attribution={basemap.attribution}
          maxZoom={basemap.maxZoom}
        />
        {basemap.labelsUrl && (
          <TileLayer url={basemap.labelsUrl} maxZoom={basemap.maxZoom} />
        )}
        <ClickCatcher onChange={onChange} />
        {hasPoint && (
          <>
            <Marker
              position={[latitude, longitude]}
              icon={createSurveyIcon(category, true)}
              draggable
              eventHandlers={{
                dragend(event) {
                  const position = event.target.getLatLng()
                  onChange(position.lat, position.lng)
                },
              }}
            />
            <Recenter latitude={latitude} longitude={longitude} />
          </>
        )}
      </MapContainer>
      <div className="pointer-events-none absolute inset-x-2 bottom-2 z-[500] flex justify-between gap-2">
        <span className="rounded bg-[#060d18]/75 px-2 py-1 font-label-telemetry text-[10px] text-white backdrop-blur">
          Klik peta untuk mengisi koordinat
        </span>
        {hasPoint && (
          <span className="rounded bg-[#060d18]/75 px-2 py-1 font-label-telemetry text-[10px] text-white backdrop-blur">
            {latitude.toFixed(6)}, {longitude.toFixed(6)}
          </span>
        )}
      </div>
    </div>
  )
}
