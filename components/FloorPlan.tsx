import { Fragment } from 'react';
import type { Room } from '@/lib/types';

interface FloorPlanProps {
  rooms: Room[];
  currentRoom: string;
  onNavigate: (roomId: string) => void;
  onAddPin: () => void;
  pickMode: boolean;
}

export default function FloorPlan({
  rooms,
  currentRoom,
  onNavigate,
  onAddPin,
  pickMode,
}: FloorPlanProps) {
  const currentIdx = rooms.findIndex(r => r.id === currentRoom);

  return (
    <div id="floor-plan">
      <div id="fp-left">
        <button
          id="btn-add-pin"
          className={pickMode ? 'active' : ''}
          title="Add info pin to this room"
          onClick={onAddPin}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" width="16" height="16">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="16" />
            <line x1="8" y1="12" x2="16" y2="12" />
          </svg>
          Add Pin
        </button>
      </div>

      <div id="fp-track">
        {rooms.map((room, i) => (
          <Fragment key={room.id}>
            {i > 0 && (
              <div className={`fp-connector${i <= currentIdx ? ' done' : ''}`} />
            )}
            <div
              className={`fp-node${room.id === currentRoom ? ' active' : ''}`}
              onClick={() => onNavigate(room.id)}
            >
              <div className="fp-dot">{i + 1}</div>
              <div className="fp-label">{room.name}</div>
            </div>
          </Fragment>
        ))}
      </div>
    </div>
  );
}
