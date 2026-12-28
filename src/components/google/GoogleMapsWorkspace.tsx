import React, { useState, useRef, useEffect } from 'react';
import {
  MapPin,
  Navigation,
  Plus,
  Trash2,
  ZoomIn,
  ZoomOut,
  Flag,
  AlertTriangle,
} from 'lucide-react';
import {
  APIProvider,
  Map as GoogleMap,
  AdvancedMarker,
  Pin,
  InfoWindow,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { GoogleAuthBar } from './GoogleAuthBar';
import { getGoogleWorkspaceToken } from '../../firebase';

const MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';
const MAP_ID = 'DEMO_MAP_ID';

interface MarkerLocation {
  id: string;
  name: string;
  category: string;
  lat: number;
  lng: number;
  description: string;
}

interface RouteSummary {
  distanceMeters?: number;
  duration?: string;
  error?: string;
}

const DEFAULT_MARKERS: MarkerLocation[] = [
  {
    id: 'm-1',
    name: 'Citigroup Center (NYC)',
    category: 'Settlement Hub',
    lat: 40.7209,
    lng: -74.0118,
    description: 'Primary New York institutional hub marker.',
  },
  {
    id: 'm-2',
    name: 'Federal Reserve Bank of NY',
    category: 'Central Bank Rail',
    lat: 40.7086,
    lng: -74.0086,
    description: 'Lower Manhattan central banking landmark.',
  },
  {
    id: 'm-3',
    name: 'Canary Wharf (London)',
    category: 'Markets Tech Hub',
    lat: 51.5054,
    lng: -0.0235,
    description: 'London Markets Technology hybrid relocation hub.',
  },
];

const RouteOverlay: React.FC<{
  origin: { lat: number; lng: number } | null;
  destination: { lat: number; lng: number } | null;
  computeKey: string;
  onResult: (summary: RouteSummary) => void;
}> = ({ origin, destination, computeKey, onResult }) => {
  const map = useMap();
  const routesLib = useMapsLibrary('routes');
  const polylinesRef = useRef<google.maps.Polyline[]>([]);
  const onResultRef = useRef(onResult);
  onResultRef.current = onResult;
  const lastKeyRef = useRef<string>('');

  useEffect(() => {
    if (!map || !routesLib || !origin || !destination || !computeKey) return;
    if (lastKeyRef.current === computeKey) return;

    let cancelled = false;
    const RouteClass = (routesLib as any).Route;

    const clearPolylines = () => {
      for (const pl of polylinesRef.current) {
        pl.setMap(null);
      }
      polylinesRef.current = [];
    };

    if (!RouteClass?.computeRoutes) {
      onResultRef.current({ error: 'Routes API library unavailable in current Maps SDK channel.' });
      lastKeyRef.current = computeKey;
      return;
    }

    RouteClass.computeRoutes({
      origin: { lat: origin.lat, lng: origin.lng },
      destination: { lat: destination.lat, lng: destination.lng },
      travelMode: 'DRIVING',
      fields: ['path', 'distanceMeters', 'durationMillis'],
    })
      .then((res: any) => {
        if (cancelled) return;
        lastKeyRef.current = computeKey;
        clearPolylines();
        const route = res?.routes?.[0];
        if (!route) {
          onResultRef.current({ error: 'No driving route found between selected pins.' });
          return;
        }
        if (typeof route.createPolylines === 'function') {
          const created = route.createPolylines() || [];
          created.forEach((pl: google.maps.Polyline) => {
            pl.setMap(map);
            polylinesRef.current.push(pl);
          });
        }
        const durationSec = route.durationMillis ? Math.round(route.durationMillis / 1000) : undefined;
        onResultRef.current({
          distanceMeters: route.distanceMeters,
          duration: durationSec !== undefined ? `${Math.max(1, Math.round(durationSec / 60))} mins` : undefined,
        });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        lastKeyRef.current = computeKey;
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED') || msg.includes('OVER_QUERY_LIMIT')) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        onResultRef.current({ error: 'Unable to compute route. Check API quota or key restrictions.' });
      });

    return () => {
      cancelled = true;
    };
  }, [map, routesLib, computeKey, origin?.lat, origin?.lng, destination?.lat, destination?.lng]);

  useEffect(() => {
    return () => {
      for (const pl of polylinesRef.current) {
        pl.setMap(null);
      }
      polylinesRef.current = [];
    };
  }, []);

  return null;
};

export const GoogleMapsWorkspace: React.FC = () => {
  const [, setToken] = useState<string | null>(getGoogleWorkspaceToken());
  const [center, setCenter] = useState<{ lat: number; lng: number }>({ lat: 40.7128, lng: -74.006 });
  const [zoom, setZoom] = useState<number>(13);
  const [mapTypeId, setMapTypeId] = useState<'roadmap' | 'satellite' | 'hybrid'>('roadmap');
  const [markers, setMarkers] = useState<MarkerLocation[]>(DEFAULT_MARKERS);
  const [selectedMarker, setSelectedMarker] = useState<MarkerLocation | null>(DEFAULT_MARKERS[0]);

  const [originId, setOriginId] = useState<string>('m-1');
  const [destId, setDestId] = useState<string>('m-2');
  const [routeKey, setRouteKey] = useState<string>('');
  const [routeSummary, setRouteSummary] = useState<RouteSummary | null>(null);

  const [newMarkerName, setNewMarkerName] = useState('');
  const [newMarkerLat, setNewMarkerLat] = useState('40.7580');
  const [newMarkerLng, setNewMarkerLng] = useState('-73.9855');

  const originMarker = markers.find((m) => m.id === originId) || null;
  const destMarker = markers.find((m) => m.id === destId) || null;

  const handleAddMarker = () => {
    const trimmed = newMarkerName.trim();
    if (!trimmed) return;
    const lat = Number.parseFloat(newMarkerLat);
    const lng = Number.parseFloat(newMarkerLng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
    const m: MarkerLocation = {
      id: `m-${Date.now()}`,
      name: trimmed,
      category: 'Custom Pin',
      lat,
      lng,
      description: 'User-defined location pin.',
    };
    setMarkers((prev) => [...prev, m]);
    setSelectedMarker(m);
    setCenter({ lat, lng });
    setNewMarkerName('');
  };

  const deleteMarker = (id: string) => {
    setMarkers((prev) => prev.filter((m) => m.id !== id));
    if (selectedMarker?.id === id) setSelectedMarker(null);
  };

  const handleComputeRoute = () => {
    if (!originMarker || !destMarker) return;
    setRouteSummary(null);
    setRouteKey(`${originMarker.id}->${destMarker.id}-${Date.now()}`);
  };

  return (
    <div id="google-maps-workspace" className="space-y-4">
      <GoogleAuthBar
        appName="Google Maps Platform"
        scopeDescription="Connect your Google Account to manage geospatial overlays alongside live Google Maps."
        onTokenChange={(t) => setToken(t)}
      />

      <div className="flex flex-col lg:flex-row lg:items-center justify-between p-4 bg-slate-900 border border-slate-800 rounded-2xl gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400">
            <MapPin className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-white">Google Maps & Spatial Hub</h2>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-red-500/20 text-red-300 border border-red-500/30">
                MAPS JS · ROUTES API
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Interactive Google Map with Advanced Markers, InfoWindows, and Routes API path calculation
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex bg-slate-950 p-1 rounded-lg border border-slate-800">
            {(['roadmap', 'satellite', 'hybrid'] as const).map((style) => (
              <button
                key={style}
                type="button"
                onClick={() => setMapTypeId(style)}
                className={`px-3 py-1 text-xs capitalize font-bold rounded-md transition-all cursor-pointer ${
                  mapTypeId === style ? 'bg-red-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                {style}
              </button>
            ))}
          </div>
          <div className="flex bg-slate-950 p-1 rounded-lg border border-slate-800">
            <button
              type="button"
              aria-label="Zoom in"
              onClick={() => setZoom((prev) => Math.min(prev + 1, 20))}
              className="p-1 text-slate-400 hover:text-white cursor-pointer"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Zoom out"
              onClick={() => setZoom((prev) => Math.max(prev - 1, 2))}
              className="p-1 text-slate-400 hover:text-white cursor-pointer"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2">
          <div className="w-full h-[520px] bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl relative">
            {MAPS_API_KEY ? (
              <APIProvider apiKey={MAPS_API_KEY} language="en" region="US">
                <GoogleMap
                  mapId={MAP_ID}
                  center={center}
                  zoom={zoom}
                  mapTypeId={mapTypeId}
                  gestureHandling="greedy"
                  onCameraChanged={(ev) => {
                    if (ev.detail.center) setCenter(ev.detail.center);
                    if (typeof ev.detail.zoom === 'number') setZoom(ev.detail.zoom);
                  }}
                  style={{ width: '100%', height: '100%' }}
                  internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                >
                  {markers.map((m) => (
                    <AdvancedMarker
                      key={m.id}
                      position={{ lat: m.lat, lng: m.lng }}
                      title={m.name}
                      onClick={() => setSelectedMarker(m)}
                    >
                      <Pin
                        background={selectedMarker?.id === m.id ? '#dc2626' : '#0f172a'}
                        borderColor="#ef4444"
                        glyphColor="#ffffff"
                      />
                    </AdvancedMarker>
                  ))}

                  {selectedMarker && (
                    <InfoWindow
                      position={{ lat: selectedMarker.lat, lng: selectedMarker.lng }}
                      onCloseClick={() => setSelectedMarker(null)}
                    >
                      <div className="text-slate-900 text-xs max-w-[220px] space-y-1">
                        <div className="font-bold flex items-center gap-1">
                          <Flag className="w-3.5 h-3.5 text-red-600" /> {selectedMarker.name}
                        </div>
                        <div className="text-[11px] text-slate-600">{selectedMarker.category}</div>
                        <p className="text-[11px]">{selectedMarker.description}</p>
                        <div className="font-mono text-[10px] text-slate-500">
                          {selectedMarker.lat.toFixed(4)}, {selectedMarker.lng.toFixed(4)}
                        </div>
                      </div>
                    </InfoWindow>
                  )}

                  {routeKey && (
                    <RouteOverlay
                      origin={originMarker ? { lat: originMarker.lat, lng: originMarker.lng } : null}
                      destination={destMarker ? { lat: destMarker.lat, lng: destMarker.lng } : null}
                      computeKey={routeKey}
                      onResult={setRouteSummary}
                    />
                  )}
                </GoogleMap>
              </APIProvider>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center space-y-2">
                <AlertTriangle className="w-8 h-8 text-amber-400" />
                <p className="text-sm font-semibold text-white">Google Maps API Key Not Configured</p>
                <p className="text-xs text-slate-400 max-w-md">
                  Restart the dev server after provisioning <code>VITE_GOOGLE_MAPS_API_KEY</code> so Vite injects it into the client bundle.
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="space-y-4">
          <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl space-y-3 shadow-lg">
            <span className="text-xs font-mono font-bold text-slate-400 flex items-center gap-1.5">
              <Navigation className="w-3.5 h-3.5 text-red-400" /> ROUTES API PATH
            </span>

            <div className="space-y-2">
              <select
                aria-label="Route origin"
                value={originId}
                onChange={(e) => setOriginId(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 text-xs text-slate-200 p-2 rounded-lg"
              >
                {markers.map((m) => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </select>
              <select
                aria-label="Route destination"
                value={destId}
                onChange={(e) => setDestId(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 text-xs text-slate-200 p-2 rounded-lg"
              >
                {markers.map((m) => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleComputeRoute}
                className="w-full py-2 bg-red-600 hover:bg-red-500 text-white font-bold text-xs rounded-lg cursor-pointer"
              >
                Compute Driving Route
              </button>
            </div>

            {routeSummary && (
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 text-xs font-mono">
                {routeSummary.error ? (
                  <p className="text-amber-400">{routeSummary.error}</p>
                ) : (
                  <div className="flex items-center justify-between text-slate-300">
                    <span>
                      Distance: <b className="text-white">
                        {routeSummary.distanceMeters !== undefined
                          ? `${(routeSummary.distanceMeters / 1609.34).toFixed(2)} mi`
                          : 'N/A'}
                      </b>
                    </span>
                    <span>
                      Duration: <b className="text-emerald-400">{routeSummary.duration || 'N/A'}</b>
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl space-y-3 shadow-lg">
            <span className="text-xs font-mono font-bold text-slate-400 flex items-center gap-1.5">
              <Plus className="w-3.5 h-3.5 text-red-400" /> ADD LOCATION PIN
            </span>

            <input
              type="text"
              placeholder="Location Name"
              value={newMarkerName}
              onChange={(e) => setNewMarkerName(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 text-xs text-slate-200 p-2 rounded-lg focus:outline-none"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="Latitude"
                value={newMarkerLat}
                onChange={(e) => setNewMarkerLat(e.target.value)}
                className="bg-slate-950 border border-slate-800 text-xs text-slate-300 p-2 rounded-lg focus:outline-none"
              />
              <input
                type="text"
                placeholder="Longitude"
                value={newMarkerLng}
                onChange={(e) => setNewMarkerLng(e.target.value)}
                className="bg-slate-950 border border-slate-800 text-xs text-slate-300 p-2 rounded-lg focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={handleAddMarker}
              className="w-full py-2 bg-red-600 hover:bg-red-500 text-white font-bold text-xs rounded-lg cursor-pointer"
            >
              Pin On Map
            </button>

            <div className="space-y-1.5 pt-2 border-t border-slate-800 max-h-40 overflow-y-auto">
              {markers.map((m) => (
                <div key={m.id} className="flex items-center justify-between text-xs bg-slate-950 px-2.5 py-1.5 rounded-lg border border-slate-800">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedMarker(m);
                      setCenter({ lat: m.lat, lng: m.lng });
                      setZoom(14);
                    }}
                    className="text-left text-slate-200 hover:text-white truncate cursor-pointer"
                  >
                    {m.name}
                  </button>
                  <button
                    type="button"
                    aria-label={`Remove ${m.name}`}
                    onClick={() => deleteMarker(m.id)}
                    className="text-slate-500 hover:text-red-400 ml-2 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
