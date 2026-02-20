'use client';

/**
 * TourApp — main client component
 *
 * This module is ONLY ever loaded in the browser (TourClientWrapper uses
 * `ssr: false`), so static top-level imports of PSV are safe — they will never
 * run on the server. Static imports also make the PSV init synchronous inside
 * useEffect, which handles React Strict-Mode's double-invoke cleanly:
 *   mount → create viewer → cleanup → destroy → mount → create fresh viewer
 */

import { useEffect, useRef, useState, useCallback } from 'react';
import { Viewer } from '@photo-sphere-viewer/core';
import { MarkersPlugin } from '@photo-sphere-viewer/markers-plugin';
import { AutorotatePlugin } from '@photo-sphere-viewer/autorotate-plugin';
import { ROOMS, ROOM_MAP } from '@/lib/rooms';
import { loadPins, savePins, genId } from '@/lib/pins';
import type { Pin, Coords } from '@/lib/types';
import HUD from './HUD';
import FloorPlan from './FloorPlan';
import InfoCard from './InfoCard';
import PinSheet from './PinSheet';
import EditSheet from './EditSheet';

// ── Marker HTML factories ──────────────────────────────────────────────────────
function navHTML(label: string) {
  return `<div class="nav-spot">
    <div class="ring ring-1"></div><div class="ring ring-2"></div>
    <div class="core">
      <div class="arrow">
        <svg viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5"
             stroke-linecap="round" stroke-linejoin="round" width="18" height="18">
          <line x1="12" y1="19" x2="12" y2="5"/>
          <polyline points="5 12 12 5 19 12"/>
        </svg>
      </div>
    </div>
    <div class="spot-label">${label}</div>
  </div>`;
}

function infoHTML(title: string) {
  return `<div class="info-spot">
    <div class="iring iring-1"></div><div class="iring iring-2"></div>
    <div class="icore">
      <svg viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5"
           stroke-linecap="round" width="15" height="15">
        <circle cx="12" cy="12" r="10"/>
        <line x1="12" y1="16" x2="12" y2="12"/>
        <line x1="12" y1="8"  x2="12.01" y2="8"/>
      </svg>
    </div>
    <div class="info-spot-label">${title}</div>
  </div>`;
}

function getNavMarkers(roomId: string) {
  return ROOM_MAP[roomId].links.map((l, i) => ({
    id: `nav-${roomId}-${i}`,
    html: navHTML(l.label),
    position: { yaw: l.yaw, pitch: l.pitch },
    size: { width: 110, height: 110 },
    data: { nav: l.to },
  }));
}

function getPinMarkers(roomId: string, pins: Pin[]) {
  return pins.filter(p => p.roomId === roomId).map(p => ({
    id: `pin-${p.id}`,
    html: infoHTML(p.title),
    position: { yaw: p.yaw, pitch: p.pitch },
    size: { width: 90, height: 90 },
    data: { pinId: p.id },
  }));
}

function getAllMarkers(roomId: string, pins: Pin[]) {
  return [...getNavMarkers(roomId), ...getPinMarkers(roomId, pins)];
}

// ── Main Component ─────────────────────────────────────────────────────────────
export default function TourApp() {
  // DOM refs
  const containerRef = useRef<HTMLDivElement>(null);
  const fadeRef      = useRef<HTMLDivElement>(null);

  // PSV instance refs (set in init effect, cleared on cleanup)
  const viewerRef    = useRef<Viewer | null>(null);
  const mpRef        = useRef<MarkersPlugin | null>(null);
  const arRef        = useRef<AutorotatePlugin | null>(null);

  // Navigation lock (not state — avoids re-render)
  const busyNavRef = useRef(false);

  // Shadow refs — let PSV event handlers always read current values
  const currentRoomRef = useRef('entry');
  const pinsRef        = useRef<Pin[]>([]);
  const pickModeRef    = useRef(false);

  // Stable callback refs so PSV listeners delegate to latest function
  const navigateToRef   = useRef<(id: string) => Promise<void>>(async () => {});
  const openInfoCardRef = useRef<(id: string) => void>(() => {});

  // React state — drives all UI re-renders
  const [currentRoom,   setCurrentRoom]   = useState('entry');
  const [pins,          setPins]          = useState<Pin[]>([]);
  const [pickMode,      setPickMode]      = useState(false);
  const [pendingCoords, setPendingCoords] = useState<Coords | null>(null);
  const [showPinSheet,  setShowPinSheet]  = useState(false);
  const [showEditSheet, setShowEditSheet] = useState(false);
  const [showInfoCard,  setShowInfoCard]  = useState(false);
  const [activePinId,   setActivePinId]   = useState<string | null>(null);
  const [activeEditId,  setActiveEditId]  = useState<string | null>(null);
  const [autoRotate,    setAutoRotate]    = useState(false);

  // Keep shadow refs in sync with state
  useEffect(() => { currentRoomRef.current = currentRoom; }, [currentRoom]);
  useEffect(() => { pinsRef.current = pins; }, [pins]);
  useEffect(() => { pickModeRef.current = pickMode; }, [pickMode]);

  // ── PSV init ──────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!containerRef.current) return;

    const initialPins = loadPins();
    setPins(initialPins);
    pinsRef.current = initialPins;

    const viewer = new Viewer({
      container:      containerRef.current,
      panorama:       ROOMS[0].panorama,
      navbar:         false,
      defaultZoomLvl: 50,
      minFov:         30,
      maxFov:         90,
      defaultPitch:   -0.12,
      moveInertia:    true,
      touchmoveTwoFingers: false,
      plugins: [
        [MarkersPlugin,    { markers: [] }],
        [AutorotatePlugin, { autostartDelay: null }],
      ],
    });

    viewerRef.current = viewer;
    mpRef.current  = viewer.getPlugin<MarkersPlugin>(MarkersPlugin);
    arRef.current  = viewer.getPlugin<AutorotatePlugin>(AutorotatePlugin);

    const mp = mpRef.current!;

    viewer.addEventListener('ready', () => {
      mp.setMarkers(getAllMarkers('entry', pinsRef.current));
    }, { once: true });

    // select-marker: marker is a direct property on the event
    mp.addEventListener('select-marker', (e) => {
      if (e.marker.data?.nav)   navigateToRef.current(e.marker.data.nav as string);
      if (e.marker.data?.pinId) openInfoCardRef.current(e.marker.data.pinId as string);
    });

    // click: coordinates are in e.data
    viewer.addEventListener('click', (e) => {
      if (!pickModeRef.current) return;
      setPendingCoords({ yaw: e.data.yaw, pitch: e.data.pitch });
      setPickMode(false);
      pickModeRef.current = false;
      document.body.classList.remove('pick-mode');
      setShowPinSheet(true);
    });

    return () => {
      viewerRef.current = null;
      mpRef.current     = null;
      arRef.current     = null;
      viewer.destroy();
    };
  }, []);

  // ── Navigation ────────────────────────────────────────────────────────────────
  const navigateTo = useCallback(async (roomId: string) => {
    if (busyNavRef.current || roomId === currentRoomRef.current) return;
    busyNavRef.current = true;

    setShowInfoCard(false);
    setShowPinSheet(false);
    setShowEditSheet(false);

    if (fadeRef.current) fadeRef.current.classList.add('active');
    await new Promise(r => setTimeout(r, 500));

    currentRoomRef.current = roomId;
    setCurrentRoom(roomId);

    const v  = viewerRef.current;
    const mp = mpRef.current;

    await v?.setPanorama(ROOM_MAP[roomId].panorama, { transition: false, showLoader: false });
    v?.rotate({ yaw: 0, pitch: -0.12 });
    mp?.setMarkers(getAllMarkers(roomId, pinsRef.current));

    if (fadeRef.current) fadeRef.current.classList.remove('active');
    await new Promise(r => setTimeout(r, 100));
    busyNavRef.current = false;
  }, []);

  useEffect(() => { navigateToRef.current = navigateTo; }, [navigateTo]);

  // ── Info card ─────────────────────────────────────────────────────────────────
  const openInfoCard = useCallback((pinId: string) => {
    setActivePinId(pinId);
    setShowInfoCard(true);
  }, []);

  useEffect(() => { openInfoCardRef.current = openInfoCard; }, [openInfoCard]);

  // ── Pick mode ─────────────────────────────────────────────────────────────────
  const startPickMode = () => {
    setShowInfoCard(false);
    setShowPinSheet(false);
    setShowEditSheet(false);
    setPickMode(true);
    document.body.classList.add('pick-mode');
    arRef.current?.stop();
    setAutoRotate(false);
  };

  const exitPickMode = () => {
    setPickMode(false);
    document.body.classList.remove('pick-mode');
  };

  // ── Pin CRUD ──────────────────────────────────────────────────────────────────
  const savePin = (title: string, description: string, imageUrl: string) => {
    if (!pendingCoords) return;
    const newPin: Pin = {
      id: genId(),
      roomId: currentRoomRef.current,
      yaw:    pendingCoords.yaw,
      pitch:  pendingCoords.pitch,
      title,
      description,
      imageUrl,
    };
    const updated = [...pinsRef.current, newPin];
    setPins(updated);
    pinsRef.current = updated;
    savePins(updated);
    mpRef.current?.setMarkers(getAllMarkers(currentRoomRef.current, updated));
    setShowPinSheet(false);
    setPendingCoords(null);
  };

  const deletePin = (pinId: string) => {
    const updated = pinsRef.current.filter(p => p.id !== pinId);
    setPins(updated);
    pinsRef.current = updated;
    savePins(updated);
    mpRef.current?.setMarkers(getAllMarkers(currentRoomRef.current, updated));
    setShowInfoCard(false);
  };

  const openEditSheet = (pinId: string) => {
    setActiveEditId(pinId);
    setShowInfoCard(false);
    setShowEditSheet(true);
  };

  const saveEdit = (title: string, description: string, imageUrl: string) => {
    if (!activeEditId) return;
    const idToReopen = activeEditId;
    const updated = pinsRef.current.map(p =>
      p.id === activeEditId ? { ...p, title, description, imageUrl } : p
    );
    setPins(updated);
    pinsRef.current = updated;
    savePins(updated);
    mpRef.current?.setMarkers(getAllMarkers(currentRoomRef.current, updated));
    setShowEditSheet(false);
    setActiveEditId(null);
    setActivePinId(idToReopen);
    setShowInfoCard(true);
  };

  // ── Auto-rotate ───────────────────────────────────────────────────────────────
  const toggleAutoRotate = () => {
    if (autoRotate) {
      arRef.current?.stop();
      setAutoRotate(false);
    } else {
      arRef.current?.start();
      setAutoRotate(true);
    }
  };

  // ── Fullscreen ────────────────────────────────────────────────────────────────
  const toggleFullscreen = () => {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
    else document.exitFullscreen?.();
  };

  // ── Keyboard shortcuts ────────────────────────────────────────────────────────
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowInfoCard(false);
        setShowPinSheet(false);
        setShowEditSheet(false);
        exitPickMode();
        return;
      }
      const idx = ROOMS.findIndex(r => r.id === currentRoomRef.current);
      if (e.key === 'ArrowRight') navigateToRef.current(ROOMS[(idx + 1) % ROOMS.length].id);
      if (e.key === 'ArrowLeft')  navigateToRef.current(ROOMS[(idx - 1 + ROOMS.length) % ROOMS.length].id);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  // ── Custom cursor ─────────────────────────────────────────────────────────────
  useEffect(() => {
    const dot  = document.getElementById('cursor-dot');
    const ring = document.getElementById('cursor-ring');
    if (!dot || !ring) return;

    let mouseX = 0, mouseY = 0, ringX = 0, ringY = 0, rafId = 0;

    const onMove = (e: MouseEvent) => {
      mouseX = e.clientX; mouseY = e.clientY;
      dot.style.left = mouseX + 'px';
      dot.style.top  = mouseY + 'px';
    };
    const animate = () => {
      ringX += (mouseX - ringX) * 0.11;
      ringY += (mouseY - ringY) * 0.11;
      ring.style.left = ringX + 'px';
      ring.style.top  = ringY + 'px';
      rafId = requestAnimationFrame(animate);
    };
    const onOver = (e: MouseEvent) => {
      const target = e.target as Element;
      const hoverable = target?.closest?.(
        'button, a, [onclick], .fp-node, .nav-spot, .info-spot, input, textarea, select'
      );
      document.body.classList.toggle('cursor-hover', !!hoverable);
    };
    const onLeave = () => { dot.style.opacity = '0'; ring.style.opacity = '0'; };
    const onEnter = () => { dot.style.opacity = '1'; ring.style.opacity = '1'; };

    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseover', onOver);
    document.addEventListener('mouseleave', onLeave);
    document.addEventListener('mouseenter', onEnter);
    rafId = requestAnimationFrame(animate);

    return () => {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseover', onOver);
      document.removeEventListener('mouseleave', onLeave);
      document.removeEventListener('mouseenter', onEnter);
      cancelAnimationFrame(rafId);
    };
  }, []);

  // ── Derived values ────────────────────────────────────────────────────────────
  const roomIdx   = ROOMS.findIndex(r => r.id === currentRoom);
  const activePin = activePinId ? (pins.find(p => p.id === activePinId) ?? null) : null;
  const editPin   = activeEditId ? (pins.find(p => p.id === activeEditId) ?? null) : null;

  return (
    <>
      {/* Custom cursor */}
      <div id="cursor-dot" />
      <div id="cursor-ring" />

      {/* PSV container — must exist in DOM before the init useEffect runs */}
      <div id="viewer" ref={containerRef} />

      {/* Fade overlay — manipulated directly for smooth CSS transition */}
      <div id="fade-overlay" ref={fadeRef} />

      {/* Pick mode overlay */}
      {pickMode && (
        <div id="pick-overlay">
          <div id="pick-banner">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
              <circle cx="12" cy="12" r="3" />
              <line x1="12" y1="2"  x2="12" y2="5"  />
              <line x1="12" y1="19" x2="12" y2="22" />
              <line x1="2"  y1="12" x2="5"  y2="12" />
              <line x1="19" y1="12" x2="22" y2="12" />
            </svg>
            Click on any object in the room to place a pin
            <button id="pick-cancel-btn" onClick={exitPickMode}>✕ Cancel</button>
          </div>
        </div>
      )}

      {/* Add-pin bottom sheet */}
      {showPinSheet && (
        <PinSheet
          onSave={savePin}
          onClose={() => { setShowPinSheet(false); setPendingCoords(null); }}
        />
      )}

      {/* Edit-pin bottom sheet */}
      {showEditSheet && editPin && (
        <EditSheet
          pin={editPin}
          onSave={saveEdit}
          onClose={() => { setShowEditSheet(false); setActiveEditId(null); }}
        />
      )}

      {/* Info card */}
      {showInfoCard && activePin && (
        <InfoCard
          pin={activePin}
          pins={pins}
          onClose={() => setShowInfoCard(false)}
          onEdit={() => openEditSheet(activePin.id)}
          onDelete={() => deletePin(activePin.id)}
        />
      )}

      {/* Top HUD */}
      <HUD
        roomName={ROOMS[roomIdx]?.name ?? ''}
        roomIndex={roomIdx + 1}
        roomCount={ROOMS.length}
        autoRotate={autoRotate}
        onToggleAutoRotate={toggleAutoRotate}
        onToggleFullscreen={toggleFullscreen}
      />

      {/* Floor plan */}
      <FloorPlan
        rooms={ROOMS}
        currentRoom={currentRoom}
        onNavigate={navigateTo}
        onAddPin={pickMode ? exitPickMode : startPickMode}
        pickMode={pickMode}
      />

      {/* First-load hint */}
      <div id="hint-box">
        <span>Drag to look around &nbsp;·&nbsp; Gold spots = move room &nbsp;·&nbsp; Blue pins = item info</span>
      </div>
    </>
  );
}
