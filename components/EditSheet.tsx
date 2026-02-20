'use client';

import { useState, useRef, useEffect } from 'react';
import type { Pin } from '@/lib/types';

interface EditSheetProps {
  pin: Pin;
  onSave: (title: string, description: string, imageUrl: string) => void;
  onClose: () => void;
}

export default function EditSheet({ pin, onSave, onClose }: EditSheetProps) {
  const [title, setTitle] = useState(pin.title);
  const [desc, setDesc] = useState(pin.description);
  const [imageUrl, setImageUrl] = useState(pin.imageUrl);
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
    <div id="edit-sheet">
      <div id="edit-sheet-card">
        <div className="sheet-handle" />
        <div className="sheet-header">
          <div className="sheet-header-left">
            <div className="pin-dot-icon blue" />
            <span>Edit pin</span>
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
              placeholder="Name"
              className={error ? 'error' : ''}
              autoComplete="off"
            />
          </div>
          <div className="form-row">
            <textarea
              value={desc}
              onChange={e => setDesc(e.target.value)}
              placeholder="Description (optional)"
              rows={2}
            />
          </div>
          <div className="form-row">
            <input
              type="text"
              value={imageUrl}
              onChange={e => setImageUrl(e.target.value)}
              placeholder="Image URL or /images/filename.jpg"
            />
          </div>
        </div>

        <div className="sheet-footer">
          <button className="sheet-btn cancel" onClick={onClose}>Cancel</button>
          <button className="sheet-btn save" onClick={handleSave}>Save Changes</button>
        </div>
      </div>
    </div>
  );
}
