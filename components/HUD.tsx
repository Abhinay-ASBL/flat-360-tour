interface HUDProps {
  roomName: string;
  roomIndex: number;
  roomCount: number;
  autoRotate: boolean;
  onToggleAutoRotate: () => void;
  onToggleFullscreen: () => void;
}

export default function HUD({
  roomName,
  roomIndex,
  roomCount,
  autoRotate,
  onToggleAutoRotate,
  onToggleFullscreen,
}: HUDProps) {
  return (
    <div id="hud-top">
      <div id="room-badge">
        <div id="room-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14">
            <path d="M3 9.5L12 3l9 6.5V20a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9.5z" />
            <path d="M9 21V12h6v9" />
          </svg>
        </div>
        <span id="room-name-hud">{roomName}</span>
        <span id="room-counter">{roomIndex} / {roomCount}</span>
      </div>

      <div id="hud-controls">
        <button
          className={`hud-btn${autoRotate ? ' on-gold' : ''}`}
          title="Auto rotate"
          onClick={onToggleAutoRotate}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
            <path d="M21.5 2v6h-6M2.5 22v-6h6M2 11.5a10 10 0 0 1 18.8-4.3M22 12.5a10 10 0 0 1-18.8 4.2" />
          </svg>
        </button>
        <button className="hud-btn" title="Fullscreen" onClick={onToggleFullscreen}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
            <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" />
          </svg>
        </button>
      </div>
    </div>
  );
}
