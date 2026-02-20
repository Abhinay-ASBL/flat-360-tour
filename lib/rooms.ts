import type { Room } from './types';

export const ROOMS: Room[] = [
  {
    id: 'entry',
    name: 'Entry Hall',
    panorama: '/images/ENTRY.jpg',
    links: [{ to: 'living1', label: 'Living Room →', yaw: 0, pitch: -0.38 }],
  },
  {
    id: 'living1',
    name: 'Living Room',
    panorama: '/images/LIVING ROOM.jpg',
    links: [
      { to: 'entry',   label: '← Entry Hall',    yaw: Math.PI, pitch: -0.38 },
      { to: 'living2', label: 'Living Room 2 →', yaw: 0,       pitch: -0.38 },
    ],
  },
  {
    id: 'living2',
    name: 'Living Room · 2',
    panorama: '/images/LIVING ROOM 2.jpg',
    links: [
      { to: 'living1', label: '← Living Room',   yaw: Math.PI, pitch: -0.38 },
      { to: 'living3', label: 'Living Room 3 →', yaw: 0,       pitch: -0.38 },
    ],
  },
  {
    id: 'living3',
    name: 'Living Room · 3',
    panorama: '/images/LIVING ROOM 3.jpg',
    links: [
      { to: 'living2',  label: '← View 2',   yaw: Math.PI, pitch: -0.38 },
      { to: 'kitchen1', label: 'Kitchen →',  yaw: 0,       pitch: -0.38 },
    ],
  },
  {
    id: 'kitchen1',
    name: 'Kitchen',
    panorama: '/images/KITCHEN.jpg',
    links: [
      { to: 'living3',  label: '← Living Room', yaw: Math.PI, pitch: -0.38 },
      { to: 'kitchen2', label: 'Kitchen 2 →',   yaw: 0,       pitch: -0.38 },
    ],
  },
  {
    id: 'kitchen2',
    name: 'Kitchen · 2',
    panorama: '/images/KITCHEN 2.jpg',
    links: [
      { to: 'kitchen1', label: '← Kitchen',    yaw: Math.PI, pitch: -0.38 },
      { to: 'entry',    label: 'Entry Hall →', yaw: 0,       pitch: -0.38 },
    ],
  },
];

export const ROOM_MAP: Record<string, Room> = Object.fromEntries(
  ROOMS.map(r => [r.id, r])
);
