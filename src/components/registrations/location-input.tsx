import { useEffect, useRef, useState } from "react"
import type { MapMouseEvent } from "maplibre-gl"
import { LocateFixedIcon, MapPinIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field"
import {
  Map,
  MapControls,
  MapMarker,
  MarkerContent,
  useMap,
  type MapRef,
} from "@/components/ui/map"

const DEFAULT_CENTER: [number, number] = [110, -7.5]
const DEFAULT_ZOOM = 5

function parseLatitude(value: string) {
  const number = Number(value)
  return value.trim() !== "" &&
    Number.isFinite(number) &&
    number >= -90 &&
    number <= 90
    ? number
    : null
}

function parseLongitude(value: string) {
  const number = Number(value)
  return value.trim() !== "" &&
    Number.isFinite(number) &&
    number >= -180 &&
    number <= 180
    ? number
    : null
}

function formatCoordinate(value: number) {
  return String(Number(value.toFixed(6)))
}

function getInitialView(latitude: string, longitude: string) {
  const lat = parseLatitude(latitude)
  const lng = parseLongitude(longitude)

  if (lat !== null && lng !== null) {
    return { center: [lng, lat] as [number, number], zoom: 15 }
  }

  return { center: DEFAULT_CENTER, zoom: DEFAULT_ZOOM }
}

function MapClickCatcher({
  onPick,
}: {
  onPick: (latitude: number, longitude: number) => void
}) {
  const { map, isLoaded } = useMap()
  const onPickRef = useRef(onPick)

  useEffect(() => {
    onPickRef.current = onPick
  }, [onPick])

  useEffect(() => {
    if (!map || !isLoaded) {
      return undefined
    }

    const handleClick = (event: MapMouseEvent) => {
      onPickRef.current(event.lngLat.lat, event.lngLat.lng)
    }

    map.on("click", handleClick)
    return () => {
      map.off("click", handleClick)
    }
  }, [map, isLoaded])

  return null
}

export function LocationInput({
  latitude,
  longitude,
  onChange,
  latitudeError,
  longitudeError,
  disabled = false,
  label = "Titik lokasi les",
  description = "Klik peta atau geser marker untuk menentukan lokasi les.",
  optional = false,
}: {
  latitude: string
  longitude: string
  onChange: (latitude: string, longitude: string) => void
  latitudeError?: string
  longitudeError?: string
  disabled?: boolean
  label?: string
  description?: string
  optional?: boolean
}) {
  const mapRef = useRef<MapRef>(null)
  const [initialView] = useState(() =>
    getInitialView(latitude, longitude)
  )
  const [locating, setLocating] = useState(false)
  const [locationError, setLocationError] = useState<string | null>(null)

  const parsedLat = parseLatitude(latitude)
  const parsedLng = parseLongitude(longitude)
  const hasPoint = parsedLat !== null && parsedLng !== null

  function updatePoint(nextLatitude: number, nextLongitude: number) {
    onChange(
      formatCoordinate(nextLatitude),
      formatCoordinate(nextLongitude)
    )
  }

  function focusPoint(nextLatitude: number, nextLongitude: number) {
    mapRef.current?.flyTo({
      center: [nextLongitude, nextLatitude],
      zoom: Math.max(mapRef.current.getZoom(), 14),
      duration: 600,
    })
  }

  function handleLocate() {
    if (!("geolocation" in navigator)) {
      setLocationError("Browser tidak mendukung geolokasi.")
      return
    }

    setLocating(true)
    setLocationError(null)

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false)
        updatePoint(position.coords.latitude, position.coords.longitude)
        focusPoint(position.coords.latitude, position.coords.longitude)
      },
      () => {
        setLocating(false)
        setLocationError(
          "Gagal mengambil lokasi. Izinkan akses lokasi atau pilih titik di peta."
        )
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    )
  }

  return (
    <Field data-invalid={Boolean(latitudeError || longitudeError)}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <FieldLabel>{label}</FieldLabel>
          <FieldDescription>{description}</FieldDescription>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {optional && hasPoint ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={disabled}
              onClick={() => {
                setLocationError(null)
                onChange("", "")
              }}
            >
              Hapus titik
            </Button>
          ) : null}
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled || locating}
            onClick={handleLocate}
          >
            <LocateFixedIcon data-icon="inline-start" />
            {locating ? "Mengambil lokasi..." : "Gunakan lokasi saat ini"}
          </Button>
        </div>
      </div>
      <div className="h-[300px] w-full overflow-hidden rounded-md border">
        <Map
          ref={mapRef}
          center={initialView.center}
          zoom={initialView.zoom}
        >
          <MapControls
            position="top-right"
            showZoom
            showCompass
            showFullscreen
          />
          <MapClickCatcher onPick={updatePoint} />
          {hasPoint ? (
            <MapMarker
              draggable
              longitude={parsedLng}
              latitude={parsedLat}
              onDrag={(lngLat) => updatePoint(lngLat.lat, lngLat.lng)}
              onDragEnd={(lngLat) => updatePoint(lngLat.lat, lngLat.lng)}
            >
              <MarkerContent>
                <div className="flex size-8 cursor-move items-center justify-center rounded-full border-2 border-background bg-primary text-primary-foreground shadow-lg">
                  <MapPinIcon className="size-4" />
                </div>
              </MarkerContent>
            </MapMarker>
          ) : null}
        </Map>
      </div>
      {locationError ? <FieldError>{locationError}</FieldError> : null}
      {latitudeError || longitudeError ? (
        <FieldError>{latitudeError ?? longitudeError}</FieldError>
      ) : null}
    </Field>
  )
}
