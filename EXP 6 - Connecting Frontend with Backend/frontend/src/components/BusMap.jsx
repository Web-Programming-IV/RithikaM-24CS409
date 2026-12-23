import { useEffect, useRef } from "react";
import L from "leaflet";
import EmptyState from "./EmptyState.jsx";

function BusMap({ selectedBus }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);

  const busNumber = selectedBus?.busNumber || "Bus";
  const stops = Array.isArray(selectedBus?.stops) ? selectedBus.stops : [];

  const busLat =
    typeof selectedBus?.currentLat === "number"
      ? selectedBus.currentLat
      : stops[0]?.lat;
  const busLng =
    typeof selectedBus?.currentLng === "number"
      ? selectedBus.currentLng
      : stops[0]?.lng;

  useEffect(() => {
    if (!containerRef.current || stops.length === 0 || typeof busLat !== "number") {
      return undefined;
    }

    if (mapRef.current) {
      mapRef.current.remove();
      mapRef.current = null;
    }

    const map = L.map(containerRef.current, {
      center: [busLat, busLng],
      zoom: 13,
      scrollWheelZoom: false,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 18,
    }).addTo(map);

    const latLngs = stops.map((stop) => [stop.lat, stop.lng]);
    L.polyline(latLngs, {
      color: "#1456d9",
      weight: 4,
      opacity: 0.85,
      dashArray: "8 6",
    }).addTo(map);

    stops.forEach((stop, index) => {
      L.circleMarker([stop.lat, stop.lng], {
        radius: 7,
        color: "#1456d9",
        weight: 2,
        fillColor: index === stops.length - 1 ? "#147d4e" : "#ffffff",
        fillOpacity: 1,
      })
        .bindPopup(`<strong>${stop.name}</strong><br/>Scheduled: ${stop.time}`)
        .addTo(map);
    });

    const busMarker = L.circleMarker([busLat, busLng], {
      radius: 10,
      color: "#ffffff",
      weight: 3,
      fillColor: selectedBus?.tripActive ? "#147d4e" : "#1456d9",
      fillOpacity: 1,
    }).addTo(map);

    busMarker
      .bindPopup(
        `<strong>Bus ${busNumber}</strong>${
          selectedBus?.replacementBusNumber
            ? ` (Replacement: ${selectedBus.replacementBusNumber})`
            : ""
        }<br/>${selectedBus?.route || "Campus Route"}<br/>Next: ${
          selectedBus?.nextStop || stops[0]?.name
        }`,
      )
      .openPopup();

    const bounds = L.latLngBounds([...latLngs, [busLat, busLng]]);
    map.fitBounds(bounds, { padding: [32, 32] });
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [
    busNumber,
    busLat,
    busLng,
    selectedBus?.route,
    selectedBus?.nextStop,
    selectedBus?.tripActive,
    selectedBus?.replacementBusNumber,
    stops,
  ]);

  if (!selectedBus || stops.length === 0) {
    return (
      <EmptyState
        title="No route stop coordinates in MongoDB"
        description="Stop coordinates for this bus are not stored yet."
      />
    );
  }

  return (
    <div className="bus-map-wrap">
      <div
        className="bus-map-canvas"
        ref={containerRef}
        aria-label={`Live map for bus ${busNumber}`}
      />
      <div className="bus-map-legend">
        <span>
          <i className="legend-dot legend-bus" /> Bus {busNumber} (
          {selectedBus?.tripActive ? "Trip active" : "Standby"})
        </span>
        <span>
          <i className="legend-dot legend-stop" /> Stops ({stops.length})
        </span>
        <span>
          <i className="legend-dot legend-campus" /> Main Campus Gate
        </span>
      </div>
    </div>
  );
}

export default BusMap;
