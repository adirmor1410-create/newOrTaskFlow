import { useEffect, useState } from 'react';
import {
  Power,
  Clock,
  AlertTriangle,
  X,
  RotateCcw,
  CheckCircle2,
} from 'lucide-react';

export interface ShutdownModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ShutdownModal({ isOpen, onClose }: ShutdownModalProps) {
  const [selectedMinutes, setSelectedMinutes] = useState(5);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [actionDone, setActionDone] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleShutdown = async (autoRestartMinutes: number | null) => {
    setIsSubmitting(true);
    try {
      const payload = autoRestartMinutes && autoRestartMinutes > 0
        ? { restartAfterSeconds: autoRestartMinutes * 60 }
        : {};

      const res = await fetch('/api/shutdown', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (autoRestartMinutes && autoRestartMinutes > 0) {
        setActionDone(`השרת נסגר עבור כולם. הוא יודלק מחדש אוטומטית בעוד ${autoRestartMinutes} דקות.`);
      } else {
        setActionDone('השרת נסגר בהצלחה עבור כולם.');
      }

      setTimeout(() => {
        window.location.reload();
      }, 1500);
    } catch (e) {
      setActionDone('פקודת הכיבוי נשלחה. השרת מתנתק...');
      setTimeout(() => {
        window.location.reload();
      }, 1500);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="סגירת שרת המערכת"
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.65)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9999,
        padding: '16px',
      }}
      onClick={onClose}
    >
      <div
        className="modal-box"
        style={{
          backgroundColor: 'var(--bg-surface, #ffffff)',
          color: 'var(--text-primary, #1e293b)',
          borderRadius: '16px',
          maxWidth: '520px',
          width: '100%',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.35)',
          border: '1px solid var(--border, #e2e8f0)',
          overflow: 'hidden',
          direction: 'rtl',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '20px 24px',
            borderBottom: '1px solid var(--border, #e2e8f0)',
            backgroundColor: 'rgba(239, 68, 68, 0.05)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: '10px',
                backgroundColor: '#DC2626',
                color: '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Power size={20} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '17px', fontWeight: 700 }}>
                סגירת שרת המערכת (לכלל המשתמשים)
              </h3>
              <span style={{ fontSize: '12px', color: 'var(--text-secondary, #64748B)' }}>
                פעולה זו תשפיע על כל חברי הצוות והמחשבים המחוברים ברשת
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="סגור חלון"
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: 'var(--text-muted, #94A3B8)',
              padding: '6px',
              borderRadius: '8px',
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: '24px' }}>
          {actionDone ? (
            <div style={{ textAlign: 'center', padding: '20px 0' }}>
              <CheckCircle2 size={48} style={{ color: '#10B981', margin: '0 auto 12px' }} />
              <h4 style={{ margin: '0 0 8px', fontSize: '16px' }}>{actionDone}</h4>
              <p style={{ margin: 0, color: '#64748B', fontSize: '13px' }}>
                החיבור לשרת נותק. הדף ירוענן כעת.
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {/* Option 1: Auto restart in X minutes */}
              <div
                style={{
                  border: '2px solid #3B82F6',
                  borderRadius: '12px',
                  padding: '16px',
                  backgroundColor: 'rgba(59, 130, 246, 0.04)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
                  <Clock size={20} style={{ color: '#3B82F6' }} />
                  <strong style={{ fontSize: '15px' }}>כיבוי זמני והדלקה מחדש אוטומטית</strong>
                </div>
                <p style={{ margin: '0 0 12px', fontSize: '13px', color: '#64748B', lineHeight: '1.4' }}>
                  השרת ייסגר כעת עבור כולם, ויידלק בחזרה באופן אוטומטי לחלוטין לאחר הזמן שנבחר.
                </p>

                {/* Minute selector */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
                  <span style={{ fontSize: '13px', fontWeight: 500 }}>זמן השבתה:</span>
                  {[5, 10, 15, 30].map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => setSelectedMinutes(mins)}
                      style={{
                        padding: '4px 12px',
                        borderRadius: '6px',
                        border: selectedMinutes === mins ? '2px solid #3B82F6' : '1px solid var(--border, #CBD5E1)',
                        backgroundColor: selectedMinutes === mins ? '#3B82F6' : 'transparent',
                        color: selectedMinutes === mins ? '#FFFFFF' : 'var(--text-secondary, #475569)',
                        fontWeight: selectedMinutes === mins ? 600 : 400,
                        cursor: 'pointer',
                        fontSize: '13px',
                      }}
                    >
                      {mins} דקות
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => handleShutdown(selectedMinutes)}
                  style={{
                    width: '100%',
                    padding: '10px',
                    borderRadius: '8px',
                    backgroundColor: '#3B82F6',
                    color: '#FFFFFF',
                    border: 'none',
                    fontWeight: 600,
                    fontSize: '14px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                  }}
                >
                  <RotateCcw size={16} />
                  <span>כבה והדלק מחדש בעוד {selectedMinutes} דקות</span>
                </button>
              </div>

              {/* Option 2: Full Permanent Shutdown */}
              <div
                style={{
                  border: '1px solid var(--border-color, #e2e8f0)',
                  borderRadius: '12px',
                  padding: '16px',
                  backgroundColor: 'rgba(239, 68, 68, 0.02)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
                  <Power size={20} style={{ color: '#DC2626' }} />
                  <strong style={{ fontSize: '15px' }}>כיבוי מלא (עד להפעלה ידנית)</strong>
                </div>
                <p style={{ margin: '0 0 12px', fontSize: '13px', color: '#64748B', lineHeight: '1.4' }}>
                  המערכת תיסגר מיד לכל המשתמשים ברשת ותישאר כבויה עד שמישהו יפעיל ידנית את <code>start-taskboard.bat</code> במחשב המארח.
                </p>

                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => handleShutdown(null)}
                  style={{
                    width: '100%',
                    padding: '10px',
                    borderRadius: '8px',
                    backgroundColor: '#DC2626',
                    color: '#FFFFFF',
                    border: 'none',
                    fontWeight: 600,
                    fontSize: '14px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                  }}
                >
                  <Power size={16} />
                  <span>כיבוי מלא ללא הפעלה אוטומטית</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        {!actionDone && (
          <div
            style={{
              padding: '12px 24px',
              backgroundColor: 'rgba(0, 0, 0, 0.02)',
              borderTop: '1px solid var(--border-color, #e2e8f0)',
              display: 'flex',
              justifyContent: 'flex-end',
            }}
          >
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: '8px 18px',
                borderRadius: '8px',
                backgroundColor: 'transparent',
                color: '#64748B',
                border: '1px solid #CBD5E1',
                cursor: 'pointer',
                fontWeight: 500,
                fontSize: '13px',
              }}
            >
              ביטול
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
