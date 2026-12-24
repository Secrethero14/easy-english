import React, { useState } from 'react';
import { X, Volume2, Trash2, RotateCw } from 'lucide-react';
import { speakText } from '../utils/speech';

export default function WordbookModal({ items, onClose, onRemove }) {
  const [flippedKeys, setFlippedKeys] = useState({});

  const toggleFlip = (key) => {
    setFlippedKeys((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 14,
            paddingBottom: 10,
            borderBottom: '1px solid var(--border)',
          }}
        >
          <div>
            <h3 style={{ margin: 0, fontFamily: 'var(--font-display)' }}>
              My Wordbook ({items.length})
            </h3>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', fontFamily: 'var(--font-bn)' }}>
              সেভ করা শব্দ ও ফ্রেজগুলোতে ক্লিক করে নিজের রিভিশন পরীক্ষা করুন
            </div>
          </div>
          <button type="button" className="icon-btn" onClick={onClose}>
            <X size={16} /> Close
          </button>
        </div>

        {items.length === 0 ? (
          <div style={{ padding: '28px 10px', textAlign: 'center', color: 'var(--text-muted)', fontFamily: 'var(--font-bn)' }}>
            এখনো কোনো শব্দ সেভ করা হয়নি। রিডারে যেকোনো শব্দে ক্লিক করে <strong>Save</strong> বাটনে চাপুন।
          </div>
        ) : (
          <div style={{ display: 'grid', gap: 10 }}>
            {items.map((item) => {
              const isFlipped = Boolean(flippedKeys[item.key]);
              return (
                <div
                  key={item.key}
                  className="qa-item"
                  style={{
                    marginBottom: 0,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    cursor: 'pointer',
                    background: isFlipped ? 'var(--bg-tint)' : 'var(--bg)',
                  }}
                  onClick={() => toggleFlip(item.key)}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '1.05rem', fontFamily: 'var(--font-serif)' }}>
                      {item.word}
                      {item.ipa && (
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginLeft: 8, fontFamily: 'monospace' }}>
                          {item.ipa}
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: '0.88rem', fontFamily: 'var(--font-bn)', marginTop: 4, color: 'var(--text-muted)' }}>
                      {isFlipped ? (
                        <strong style={{ color: 'var(--primary)' }}>{item.meaningBn}</strong>
                      ) : (
                        <span>অর্থ দেখতে কার্ডে ক্লিক করুন...</span>
                      )}
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 6 }} onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => toggleFlip(item.key)}
                      title="Flip"
                    >
                      <RotateCw size={14} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => speakText(item.word)}
                      title="উচ্চারণ শুনুন"
                    >
                      <Volume2 size={14} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => onRemove(item.key)}
                      title="মুছুন"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
