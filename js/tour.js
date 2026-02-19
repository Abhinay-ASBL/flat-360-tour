/**
 * Flat Virtual Tour — 360°  v3
 * Photo Sphere Viewer v5 + MarkersPlugin
 *
 * Flow:
 *  1. "Add Pin" button → pick mode (crosshair cursor)
 *  2. Click on any object in the panorama → bottom sheet slides up
 *  3. Fill in name / description / image → Save
 *  4. Blue pin appears on the object
 *  5. Click blue pin → rich info card opens immediately (no Edit step)
 *  6. Edit / Delete from inside the info card
 */

import { Viewer }        from '@photo-sphere-viewer/core';
import { MarkersPlugin } from '@photo-sphere-viewer/markers-plugin';

/* ─── Room definitions ─────────────────── */
const ROOMS = [
  {
    id:'entry',   name:'Entry Hall',        panorama:'images/ENTRY.jpg',
    links:[{ to:'living1', label:'Living Room →', yaw:0, pitch:-0.38 }],
  },
  {
    id:'living1', name:'Living Room',       panorama:'images/LIVING ROOM.jpg',
    links:[
      { to:'entry',   label:'← Entry Hall',    yaw:Math.PI, pitch:-0.38 },
      { to:'living2', label:'Living Room 2 →', yaw:0,       pitch:-0.38 },
    ],
  },
  {
    id:'living2', name:'Living Room · 2',   panorama:'images/LIVING ROOM 2.jpg',
    links:[
      { to:'living1', label:'← Living Room',   yaw:Math.PI, pitch:-0.38 },
      { to:'living3', label:'Living Room 3 →', yaw:0,       pitch:-0.38 },
    ],
  },
  {
    id:'living3', name:'Living Room · 3',   panorama:'images/LIVING ROOM 3.jpg',
    links:[
      { to:'living2',  label:'← View 2',   yaw:Math.PI, pitch:-0.38 },
      { to:'kitchen1', label:'Kitchen →',  yaw:0,       pitch:-0.38 },
    ],
  },
  {
    id:'kitchen1', name:'Kitchen',          panorama:'images/KITCHEN.jpg',
    links:[
      { to:'living3',  label:'← Living Room', yaw:Math.PI, pitch:-0.38 },
      { to:'kitchen2', label:'Kitchen 2 →',   yaw:0,       pitch:-0.38 },
    ],
  },
  {
    id:'kitchen2', name:'Kitchen · 2',      panorama:'images/KITCHEN 2.jpg',
    links:[
      { to:'kitchen1', label:'← Kitchen',    yaw:Math.PI, pitch:-0.38 },
      { to:'entry',    label:'Entry Hall →', yaw:0,       pitch:-0.38 },
    ],
  },
];
const ROOM_MAP = Object.fromEntries(ROOMS.map(r => [r.id, r]));

/* ─── Info-point storage ───────────────── */
let pins = [];
const STORAGE_KEY = 'tour_pins_v3';

function loadPins()  { try { pins = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); } catch { pins = []; } }
function savePins()  { localStorage.setItem(STORAGE_KEY, JSON.stringify(pins)); }
function genId()     { return 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2,5); }

/* ─── App state ────────────────────────── */
let currentRoom  = 'entry';
let busyNav      = false;
let pickMode     = false;
let pendingCoords = null;    // { yaw, pitch } after user clicks in pick mode
let activeEditId  = null;    // id being edited

/* ─── DOM refs ──────────────────────────── */
const $ = id => document.getElementById(id);

const fadeEl         = $('fade-overlay');
const roomNameEl     = $('room-name-hud');
const roomCountEl    = $('room-counter');
const fpTrack        = $('fp-track');
const btnAutorotate  = $('btn-autorotate');
const btnFs          = $('btn-fs');
const btnAddPin      = $('btn-add-pin');

// Pick mode
const pickOverlay    = $('pick-overlay');
const pickCancelBtn  = $('pick-cancel-btn');

// Add-pin bottom sheet
const pinSheet       = $('pin-sheet');
const pinTitle       = $('pin-title');
const pinDesc        = $('pin-desc');
const pinImage       = $('pin-image');
const sheetClose     = $('sheet-close');
const sheetCancelBtn = $('sheet-cancel-btn');
const sheetSaveBtn   = $('sheet-save-btn');

// Edit bottom sheet
const editSheet      = $('edit-sheet');
const editTitle      = $('edit-title');
const editDesc       = $('edit-desc');
const editImage      = $('edit-image');
const editSheetClose = $('edit-sheet-close');
const editCancelBtn  = $('edit-cancel-btn');
const editSaveBtn    = $('edit-save-btn');

// Info card
const infoCard       = $('info-card');
const infoCardClose  = $('info-card-close');
const infoCardImgW   = $('info-card-img-wrap');
const infoCardImg    = $('info-card-img');
const infoCardTitle  = $('info-card-title');
const infoCardDesc   = $('info-card-desc');
const cardRoomTag    = $('card-room-tag');
const cardIndex      = $('card-index');
const cardEditBtn    = $('card-edit-btn');
const cardDeleteBtn  = $('card-delete-btn');

/* ─── Helpers ───────────────────────────── */
const wait   = ms => new Promise(r => setTimeout(r, ms));
const r2d    = r  => (r * 180 / Math.PI).toFixed(2);
const d2r    = d  => Number(d) * Math.PI / 180;
const show   = el => el.classList.remove('hidden');
const hide   = el => el.classList.add('hidden');

/* ─── Floor plan ────────────────────────── */
function buildFloorPlan() {
  fpTrack.innerHTML = '';
  ROOMS.forEach((room, i) => {
    if (i > 0) {
      const c = document.createElement('div');
      c.className = 'fp-connector'; c.id = `fpc-${i}`;
      fpTrack.appendChild(c);
    }
    const n = document.createElement('div');
    n.className = 'fp-node' + (room.id === currentRoom ? ' active' : '');
    n.id = `fpn-${room.id}`;
    n.innerHTML = `<div class="fp-dot">${i+1}</div><div class="fp-label">${room.name}</div>`;
    n.onclick = () => navigateTo(room.id);
    fpTrack.appendChild(n);
  });
}
function syncFloorPlan() {
  const ci = ROOMS.findIndex(r => r.id === currentRoom);
  ROOMS.forEach((room, i) => {
    $(`fpn-${room.id}`)?.classList.toggle('active', room.id === currentRoom);
    if (i > 0) $(`fpc-${i}`)?.classList.toggle('done', i <= ci);
  });
}

/* ─── Marker HTML factories ─────────────── */
function navHTML(label) {
  return `<div class="nav-spot">
    <div class="ring ring-1"></div><div class="ring ring-2"></div>
    <div class="core">
      <div class="arrow">
        <svg viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5"
             stroke-linecap="round" stroke-linejoin="round" width="18" height="18">
          <line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/>
        </svg>
      </div>
    </div>
    <div class="spot-label">${label}</div>
  </div>`;
}
function infoHTML(title) {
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

/* ─── Marker builders ───────────────────── */
function navMarkers(room) {
  return room.links.map((l, i) => ({
    id: `nav-${room.id}-${i}`,
    html: navHTML(l.label),
    position: { yaw: l.yaw, pitch: l.pitch },
    size: { width: 110, height: 110 },
    data: { nav: l.to },
  }));
}
function pinMarkersForRoom(roomId) {
  return pins.filter(p => p.roomId === roomId).map(p => ({
    id: `pin-${p.id}`,
    html: infoHTML(p.title),
    position: { yaw: p.yaw, pitch: p.pitch },
    size: { width: 90, height: 90 },
    data: { pinId: p.id },
  }));
}
function allMarkers(roomId) {
  return [...navMarkers(ROOM_MAP[roomId]), ...pinMarkersForRoom(roomId)];
}

/* ─── PSV Viewer ────────────────────────── */
const viewer = new Viewer({
  container:   $('viewer'),
  panorama:    ROOMS[0].panorama,
  navbar:      false,
  defaultZoomLvl: 50,
  minFov: 30, maxFov: 90,
  defaultPitch: -0.12,
  moveInertia:  true,
  touchmoveTwoFingers: false,
  plugins: [[MarkersPlugin, { markers: [] }]],
});

const mp = viewer.getPlugin(MarkersPlugin);

viewer.addEventListener('ready', () => {
  mp.setMarkers(allMarkers(currentRoom));
}, { once: true });

/* ─── Marker click ──────────────────────── */
mp.addEventListener('select-marker', ({ marker }) => {
  if (marker.data?.nav)   navigateTo(marker.data.nav);
  if (marker.data?.pinId) openInfoCard(marker.data.pinId);
});

/* ─── PSV background click (pick mode) ─── */
viewer.addEventListener('click', ({ data }) => {
  if (!pickMode) return;
  pendingCoords = { yaw: data.yaw, pitch: data.pitch };
  exitPickMode();
  openPinSheet();
});

/* ─── Navigation ────────────────────────── */
async function navigateTo(roomId) {
  if (busyNav || roomId === currentRoom) return;
  busyNav = true;
  closeAll();

  fadeEl.classList.add('active');
  await wait(500);

  currentRoom = roomId;
  const room  = ROOM_MAP[roomId];

  await viewer.setPanorama(room.panorama, { transition: false, showLoader: false });
  viewer.rotate({ yaw: 0, pitch: -0.12 });
  mp.setMarkers(allMarkers(roomId));

  const idx = ROOMS.findIndex(r => r.id === roomId);
  roomNameEl.textContent  = room.name;
  roomCountEl.textContent = `${idx+1} / ${ROOMS.length}`;
  syncFloorPlan();

  fadeEl.classList.remove('active');
  await wait(100);
  busyNav = false;
}

/* keyboard */
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { closeAll(); exitPickMode(); return; }
  const idx = ROOMS.findIndex(r => r.id === currentRoom);
  if (e.key === 'ArrowRight') navigateTo(ROOMS[(idx+1) % ROOMS.length].id);
  if (e.key === 'ArrowLeft')  navigateTo(ROOMS[(idx-1+ROOMS.length) % ROOMS.length].id);
});

/* ─── PICK MODE ─────────────────────────── */
btnAddPin.addEventListener('click', () => {
  if (pickMode) { exitPickMode(); return; }
  closeAll();
  pickMode = true;
  show(pickOverlay);
  btnAddPin.classList.add('active');
  document.body.classList.add('pick-mode');
  viewer.stopAutorotate();
});
function exitPickMode() {
  pickMode = false;
  hide(pickOverlay);
  btnAddPin.classList.remove('active');
  document.body.classList.remove('pick-mode');
}
pickCancelBtn.addEventListener('click', exitPickMode);

/* ─── ADD-PIN BOTTOM SHEET ──────────────── */
function openPinSheet() {
  pinTitle.value = '';
  pinDesc.value  = '';
  pinImage.value = '';
  pinTitle.classList.remove('error');
  show(pinSheet);
  setTimeout(() => pinTitle.focus(), 100);
}
function closePinSheet() { hide(pinSheet); pendingCoords = null; }

sheetClose.addEventListener('click',     closePinSheet);
sheetCancelBtn.addEventListener('click', closePinSheet);

sheetSaveBtn.addEventListener('click', () => {
  const title = pinTitle.value.trim();
  if (!title) { pinTitle.classList.add('error'); pinTitle.focus(); return; }
  pinTitle.classList.remove('error');

  pins.push({
    id:          genId(),
    roomId:      currentRoom,
    yaw:         pendingCoords.yaw,
    pitch:       pendingCoords.pitch,
    title,
    description: pinDesc.value.trim(),
    imageUrl:    pinImage.value.trim(),
  });

  savePins();
  mp.setMarkers(allMarkers(currentRoom));
  closePinSheet();
});

/* ─── INFO CARD ─────────────────────────── */
function openInfoCard(pinId) {
  const pin = pins.find(p => p.id === pinId);
  if (!pin) return;

  // Populate card
  infoCardTitle.textContent = pin.title || '—';
  infoCardDesc.textContent  = pin.description || '';
  infoCardDesc.style.display = pin.description ? 'block' : 'none';

  cardRoomTag.textContent = ROOM_MAP[pin.roomId]?.name || pin.roomId;
  const roomPins = pins.filter(p => p.roomId === pin.roomId);
  const pinNum   = roomPins.findIndex(p => p.id === pinId) + 1;
  cardIndex.textContent = `Pin ${pinNum} of ${roomPins.length}`;

  if (pin.imageUrl) {
    infoCardImg.src = pin.imageUrl;
    infoCardImg.onerror = () => hide(infoCardImgW);
    show(infoCardImgW);
  } else {
    hide(infoCardImgW);
    infoCardImg.src = '';
  }

  cardEditBtn.dataset.id   = pinId;
  cardDeleteBtn.dataset.id = pinId;

  show(infoCard);
}

infoCardClose.addEventListener('click', () => hide(infoCard));
infoCard.addEventListener('click', e => { if (e.target === infoCard) hide(infoCard); });

/* Delete from info card */
cardDeleteBtn.addEventListener('click', e => {
  const id = e.currentTarget.dataset.id;
  pins = pins.filter(p => p.id !== id);
  savePins();
  mp.setMarkers(allMarkers(currentRoom));
  hide(infoCard);
});

/* Open edit sheet from info card */
cardEditBtn.addEventListener('click', e => {
  const id  = e.currentTarget.dataset.id;
  const pin = pins.find(p => p.id === id);
  if (!pin) return;
  hide(infoCard);
  activeEditId = id;
  editTitle.value = pin.title        || '';
  editDesc.value  = pin.description  || '';
  editImage.value = pin.imageUrl     || '';
  show(editSheet);
  setTimeout(() => editTitle.focus(), 100);
});

/* ─── EDIT BOTTOM SHEET ─────────────────── */
function closeEditSheet() { hide(editSheet); activeEditId = null; }

editSheetClose.addEventListener('click',  closeEditSheet);
editCancelBtn.addEventListener('click',   closeEditSheet);

editSaveBtn.addEventListener('click', () => {
  const title = editTitle.value.trim();
  if (!title) { editTitle.classList.add('error'); editTitle.focus(); return; }
  editTitle.classList.remove('error');

  const pin = pins.find(p => p.id === activeEditId);
  if (!pin) return;

  pin.title       = title;
  pin.description = editDesc.value.trim();
  pin.imageUrl    = editImage.value.trim();

  savePins();
  mp.setMarkers(allMarkers(currentRoom));
  closeEditSheet();

  // Reopen info card to show updated content
  openInfoCard(activeEditId);
});

/* ─── Close all panels ──────────────────── */
function closeAll() {
  hide(infoCard);
  hide(pinSheet);
  hide(editSheet);
}

/* ─── Auto-rotate ───────────────────────── */
btnAutorotate.addEventListener('click', () => {
  const on = btnAutorotate.classList.toggle('on-gold');
  if (on) viewer.startAutorotate({ autostopDelay: null, autorotatePitch: -0.12 });
  else    viewer.stopAutorotate();
});

/* ─── Fullscreen ────────────────────────── */
btnFs.addEventListener('click', () => {
  if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
  else document.exitFullscreen?.();
});

/* ─── Init ──────────────────────────────── */
loadPins();
buildFloorPlan();

/* ─── Custom cursor ─────────────────────── */
const cursorDot  = document.getElementById('cursor-dot');
const cursorRing = document.getElementById('cursor-ring');

let mouseX = 0, mouseY = 0;
let ringX  = 0, ringY  = 0;

document.addEventListener('mousemove', e => {
  mouseX = e.clientX;
  mouseY = e.clientY;
  cursorDot.style.left = mouseX + 'px';
  cursorDot.style.top  = mouseY + 'px';
});

(function animateRing() {
  ringX += (mouseX - ringX) * 0.11;
  ringY += (mouseY - ringY) * 0.11;
  cursorRing.style.left = ringX + 'px';
  cursorRing.style.top  = ringY + 'px';
  requestAnimationFrame(animateRing);
})();

document.addEventListener('mouseover', e => {
  const hoverable = e.target.closest(
    'button, a, [onclick], .fp-node, .nav-spot, .info-spot, input, textarea, select'
  );
  document.body.classList.toggle('cursor-hover', !!hoverable);
});

document.addEventListener('mouseleave', () => {
  cursorDot.style.opacity  = '0';
  cursorRing.style.opacity = '0';
});
document.addEventListener('mouseenter', () => {
  cursorDot.style.opacity  = '1';
  cursorRing.style.opacity = '1';
});
