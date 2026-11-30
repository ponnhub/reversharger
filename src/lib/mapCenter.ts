/** Last map view; used to open an OpenStreetMap note at the map centre. Not stored anywhere. */
export const mapView = { lat: 13.7563, lng: 100.5018, zoom: 12 };
export function setMapView(lat: number, lng: number, zoom: number) { mapView.lat = lat; mapView.lng = lng; mapView.zoom = zoom; }

/** OpenStreetMap "new note" page centred on a point (no backend, nothing sent by us) */
export const osmNoteUrl = (lat: number, lng: number, zoom = 17) =>
  `https://www.openstreetmap.org/note/new#map=${Math.round(zoom)}/${lat.toFixed(5)}/${lng.toFixed(5)}`;
