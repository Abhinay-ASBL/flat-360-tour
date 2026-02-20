'use client';

import { useState, useRef, useEffect } from 'react';

interface PinSheetProps {
  onSave: (title: string, description: string, imageUrl: string) => void;
  onClose: () => void;
}

export default function PinSheet({ onSave, onClose }: PinSheetProps) {
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [error, setError] = useState(false);
  const titleRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setTimeout(() => titleRef.current?.focus(), 100);
  }, []);

  const handleSave = () => {
    if (!title.trim()) { setError(true); return; }
    onSave(title.trim(), desc.trim(), imageUrl.trim());
  };

  return (
    <div id="pin-sheet">
      <div id="pin-sheet-card">
        <div className="sheet-handle" />
        <div className="sheet-header">
          <div className="sheet-header-left">
            <div className="pin-dot-icon" />
            <span>Name this pin</span>
          </div>
          <button className="sheet-close-btn" onClick={onClose}>✕</button>
        </div>

        <div className="sheet-body">
          <div className="form-row">
            <input
              ref={titleRef}
              type="text"
              value={title}
              onChange={e => { setTitle(e.target.value); setError(false); }}
              placeholder="e.g.  L-Shape Sofa, TV Unit, Balcony …"
              className={error ? 'error' : ''}
              autoComplete="off"
            />
          </div>
          <div className="form-row">
            <textarea
              value={desc}
              onChange={e => setDesc(e.target.value)}
              placeholder="Short description  (optional)"
              rows={2}
            />
          </div>
          <div className="form-row">
            <input
              type="text"
              value={imageUrl}
              onChange={e => setImageUrl(e.target.value)}
              placeholder="Image — paste URL or type  /images/filename.jpg"
            />
            <div className="form-hint">Put images in the /public/images/ folder and type /images/filename.jpg</div>
          </div>
        </div>

        <div className="sheet-footer">
          <button className="sheet-btn cancel" onClick={onClose}>Cancel</button>
          <button className="sheet-btn save" onClick={handleSave}>Save Pin</button>
        </div>
      </div>
    </div>
  );
}
