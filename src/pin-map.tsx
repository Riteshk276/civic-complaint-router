import { useEffect, useRef } from 'react';
import { map, circleMarker, polygon, tileLayer, type LeafletMouseEvent, type Map } from 'leaflet';
import boundary from '../data/delhi-boundary.json';
import type { Pin } from '../supabase/functions/_shared/location';
import 'leaflet/dist/leaflet.css';


export default function PinMap({ pin, onChange, privateMap }: { pin: Pin; onChange: (pin: Pin) => void; privateMap: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  const instance = useRef<Map>(null);
  const marker = useRef<ReturnType<typeof circleMarker>>(null);
  const current = useRef({ pin, onChange });
  useEffect(() => { current.current = { pin, onChange }; }, [pin, onChange]);

  useEffect(() => {
    const initial = current.current.pin;
    const leaflet = map(host.current!, { keyboard: false }).setView([initial.lat, initial.lon], privateMap ? 10 : 13);
    instance.current = leaflet;
    if (privateMap) {
      polygon(boundary.coordinates.map(ring => ring.map(([lon, lat]): [number, number] => [lat, lon])),
        { interactive: false, color: '#5b796b', fillColor: '#b6ccbf' }).addTo(leaflet);
    } else tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',
    }).addTo(leaflet);
    const dot = circleMarker([initial.lat, initial.lon], {
      radius: 13, color: '#fff', weight: 3, fillColor: '#216451', fillOpacity: 1,
    }).addTo(leaflet);
    marker.current = dot;
    const pinNode = dot.getElement();
    pinNode?.classList.add('map-pin');
    let moving = false;
    const move = (event: PointerEvent) => {
      if (!moving) return;
      const point = leaflet.mouseEventToLatLng(event);
      dot.setLatLng(point);
    };
    const finish = (event: PointerEvent) => {
      if (!moving) return;
      moving = false;
      leaflet.dragging.enable();
      const point = event.type === 'pointercancel' ? dot.getLatLng() : leaflet.mouseEventToLatLng(event);
      current.current.onChange({ lat: point.lat, lon: point.wrap().lng });
    };
    const start = (event: Event) => {
      const pointer = event as PointerEvent;
      if (pointer.button !== 0) return;
      event.preventDefault();
      event.stopPropagation();
      moving = true;
      leaflet.dragging.disable();
      pinNode?.setPointerCapture(pointer.pointerId);
    };
    pinNode?.addEventListener('pointerdown', start);
    pinNode?.addEventListener('pointermove', move as EventListener);
    pinNode?.addEventListener('pointerup', finish as EventListener);
    pinNode?.addEventListener('pointercancel', finish as EventListener);
    leaflet.on('click', (event: LeafletMouseEvent) => {
      current.current.onChange({ lat: event.latlng.lat, lon: event.latlng.wrap().lng });
    });
    return () => {
      pinNode?.removeEventListener('pointerdown', start);
      pinNode?.removeEventListener('pointermove', move as EventListener);
      pinNode?.removeEventListener('pointerup', finish as EventListener);
      pinNode?.removeEventListener('pointercancel', finish as EventListener);
      leaflet.remove();
      instance.current = null;
      marker.current = null;
    };
  }, [privateMap]);

  useEffect(() => {
    const point: [number, number] = [pin.lat, pin.lon];
    marker.current?.setLatLng(point);
    if (instance.current && !instance.current.getBounds().pad(-.15).contains(point)) {
      instance.current.panTo(point, { animate: false });
    }
  }, [pin]);

  return <div
    ref={host}
    className="pin-map"
    tabIndex={0}
    role="region"
    aria-label="Pin map. Use arrow keys to move the pin."
    onKeyDown={event => {
      if (event.target !== event.currentTarget || !event.key.startsWith('Arrow')) return;
      event.preventDefault();
      const step = event.shiftKey ? .001 : .0001;
      onChange({
        lat: Math.max(-90, Math.min(90, pin.lat + (event.key === 'ArrowUp' ? step : event.key === 'ArrowDown' ? -step : 0))),
        lon: Math.max(-180, Math.min(180, pin.lon + (event.key === 'ArrowRight' ? step : event.key === 'ArrowLeft' ? -step : 0))),
      });
    }}
  />;
}
