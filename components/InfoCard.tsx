import type { Pin } from '@/lib/types';
import { ROOM_MAP } from '@/lib/rooms';

interface InfoCardProps {
  pin: Pin;
  pins: Pin[];
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

export default function InfoCard({ pin, pins, onClose, onEdit, onDelete }: InfoCardProps) {
  const roomPins = pins.filter(p => p.roomId === pin.roomId);
  const pinNum = roomPins.findIndex(p => p.id === pin.id) + 1;

  return (
    <div id="info-card" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div id="info-card-inner">
        <button id="info-card-close" className="card-close-btn" onClick={onClose}>✕</button>

        {pin.imageUrl && (
          <div id="info-card-img-wrap">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              id="info-card-img"
              src={pin.imageUrl}
              alt=""
              onError={e => { (e.currentTarget.parentElement as HTMLElement).style.display = 'none'; }}
            />
          </div>
        )}

        <div id="info-card-body">
          <div className="card-meta">
            <span className="card-room-tag">{ROOM_MAP[pin.roomId]?.name ?? pin.roomId}</span>
            <span className="card-separator">·</span>
            <span className="card-index">Pin {pinNum} of {roomPins.length}</span>
          </div>
          <h2 id="info-card-title">{pin.title || '—'}</h2>
          {pin.description && <p id="info-card-desc">{pin.description}</p>}
        </div>

        <div id="info-card-footer">
          <button className="card-action-btn edit-btn" onClick={onEdit}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
            </svg>
            Edit
          </button>
          <button className="card-action-btn delete-btn" onClick={onDelete}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14">
              <polyline points="3 6 5 6 21 6" />
              <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
              <path d="M10 11v6M14 11v6M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
            </svg>
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}
