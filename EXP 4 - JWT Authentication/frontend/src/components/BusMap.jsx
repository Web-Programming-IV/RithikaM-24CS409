import { useEffect, useRef } from "react";
import L from "leaflet";
import { defaultRouteMeta, sampleBusRoutes } from "../data/campusSampleData.js";

function BusMap({ selectedBus, activePosition }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);

  const busNumber = selectedBus?.busNumber || "CR-08";
  const routeMeta = sampleBusRoutes[busNumber] || defaultRouteMeta;
  const stops = routeMeta.stops;
  const busCoords = activePosition
    ? [activePosition.lat, activePosition.lng]
    : [stops[1]?.lat || stops[0].lat, stops[1]?.lng || stops[0].lng];

  useEffect(() => {
    if (!containerRef.current) {
      return undefined;
    }

    if (mapRef.current) {
      mapRef.current.remove();
      mapRef.current = null;
    }

    const map = L.map(containerRef.current, {
      center: busCoords,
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
      opacity: 0.8,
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

    const busMarker = L.circleMarker(busCoords, {
      radius: 10,
      color: "#ffffff",
      weight: 3,
      fillColor: "#1456d9",
      fillOpacity: 1,
    }).addTo(map);

    busMarker
      .bindPopup(
        `<strong>Bus ${busNumber}</strong><br/>${selectedBus?.route || "Campus Route"}<br/>Next: ${selectedBus?.nextStop || stops[1]?.name}`,
      )
      .openPopup();

    const bounds = L.latLngBounds([...latLngs, busCoords]);
    map.fitBounds(bounds, { padding: [32, 32] });
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [busNumber, selectedBus?.route, selectedBus?.nextStop, activePosition?.lat, activePosition?.lng]);

  return (
    <div className="bus-map-wrap">
      <div className="bus-map-canvas" ref={containerRef} aria-label={`Route map for bus ${busNumber}`} />
      <div className="bus-map-legend">
        <span>
          <i className="legend-dot legend-bus" /> Bus {busNumber} position
        </span>
        <span>
          <i className="legend-dot legend-stop" /> Route stops ({stops.length})
        </span>
        <span>
          <i className="legend-dot legend-campus" /> Main Campus Gate
        </span>
      </div>
    </div>
  );
}

export default BusMap;
