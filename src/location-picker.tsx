import { lazy, Suspense, useState } from 'react';
import { locate, parsePin, type Pin } from '../supabase/functions/_shared/location';

const PinMap = lazy(() => import('./pin-map'));
export const delhiPin: Pin = { lat: 28.6139, lon: 77.209 };

export function LocationPicker({ initial, onConfirm }: {
  initial: Pin | null;
  onConfirm: (pin: Pin | null) => void;
}) {
  const [showMap, setShowMap] = useState(Boolean(initial));
  const [pin, setPin] = useState(initial ?? delhiPin);
  const [latitude, setLatitude] = useState(String(Number(pin.lat.toFixed(6))));
  const [longitude, setLongitude] = useState(String(Number(pin.lon.toFixed(6))));
  const [notice, setNotice] = useState('');
  const [accuracy, setAccuracy] = useState<number>();
  const [mapView, setMapView] = useState(0);
  const [waiting, setWaiting] = useState(false);
  const [borderConfirmed, setBorderConfirmed] = useState(false);
  const parsedPin = latitude.trim() && longitude.trim() ? parsePin({ lat: Number(latitude), lon: Number(longitude) }) : null;
  const validPin = parsedPin && Number(pin.lat.toFixed(6)) === parsedPin.lat && Number(pin.lon.toFixed(6)) === parsedPin.lon ? pin : parsedPin;
  const nearBorder = validPin && locate(validPin, false).coverage === 'unknown';
  function update(next: Pin) {
    setPin(next);
    setLatitude(String(Number(next.lat.toFixed(6))));
    setLongitude(String(Number(next.lon.toFixed(6))));
    setBorderConfirmed(false);
  }
  function field(lat: string, lon: string) {
    setLatitude(lat);
    setLongitude(lon);
    setBorderConfirmed(false);
    const next = lat.trim() && lon.trim() && parsePin({ lat: Number(lat), lon: Number(lon) });
    if (next) setPin(next);
  }
  function openMap() {
    setMapView(view => view + 1);
    setShowMap(true);
  }
  function useLocation() {
    setWaiting(true);
    setNotice('');
    const failed = () => {
      setWaiting(false);
      setAccuracy(undefined);
      update(delhiPin);
      setNotice('Your location is unavailable. The map is open on Delhi. Move the pin to the problem.');
      openMap();
    };
    if (!navigator.geolocation) { failed(); return; }
    navigator.geolocation.getCurrentPosition(position => {
      setWaiting(false);
      const device = parsePin({ lat: position.coords.latitude, lon: position.coords.longitude });
      if (!device) return failed();
      setAccuracy(Math.round(position.coords.accuracy));
      update(device);
      openMap();
    }, failed, { timeout: 8000, maximumAge: 0 });
  }

  const privacy = <div className="location-privacy small">
    <p>We save only the pin you confirm. The exact pin stays private to your visit and is deleted after seven days. Shared links show it to about 100 m.</p>
    <p>OpenStreetMap can see the approximate area you view.</p>
  </div>;
  const options = <div className="actions location-actions">
    <button type="button" disabled={waiting} onClick={useLocation}>{waiting ? 'Finding location…' : 'Use my location'}</button>
    <button type="button" className="quiet" disabled={waiting} onClick={() => {
      if (!showMap) update(delhiPin);
      openMap();
    }}>Place the pin myself</button>
  </div>;
  return <div className="stack">
    <h2>Where is it?</h2>
    {!showMap && <>{privacy}{options}</>}
    {notice && <p className="notice" role="status">{notice}</p>}
    {accuracy !== undefined && <p role="status">Location accuracy about {accuracy} m.</p>}
    {showMap && <>
      <p className="small">Tap the map, drag the pin, or focus the map and use arrow keys.</p>
      <Suspense fallback={<p role="status">Opening map…</p>}><PinMap key={mapView} pin={pin} onChange={update} /></Suspense>
      <div className="pin-confirm-controls">
        {!validPin && <p>Enter a latitude from −90 to 90 and a longitude from −180 to 180.</p>}
        {waiting && <p>Wait for your location to be found.</p>}
        {nearBorder && <label className="check"><input type="checkbox" checked={borderConfirmed}
          onChange={event => setBorderConfirmed(event.target.checked)} /> This pin is near the Delhi border. I checked its position.</label>}
        <button type="button" className="location-pin-confirm" disabled={!validPin || waiting || Boolean(nearBorder && !borderConfirmed)}
          onClick={() => { if (validPin) onConfirm(validPin); }}>Confirm pin</button>
      </div>
      <div className="coordinate-grid">
        <label>Latitude<input inputMode="decimal" value={latitude} onChange={event => field(event.target.value, longitude)} /></label>
        <label>Longitude<input inputMode="decimal" value={longitude} onChange={event => field(latitude, event.target.value)} /></label>
      </div>
      {privacy}
      {options}
    </>}
    <button type="button" className="quiet" disabled={waiting} onClick={() => onConfirm(null)}>Continue without a pin</button>
  </div>;
}
