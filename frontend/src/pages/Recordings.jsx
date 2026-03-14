import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mic2, Clock, Phone, Calendar, ChevronDown, ChevronUp, Trash2, RefreshCw } from 'lucide-react';
import api from '../api';

const PAGE = {
  initial:   { opacity: 0, y: 12 },
  animate:   { opacity: 1, y: 0,  transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] } },
  exit:      { opacity: 0, y: -8, transition: { duration: 0.3 } },
};

const CHANNELS = { twilio: 'Phone', browser: 'Browser', whatsapp: 'WhatsApp' };

function formatDuration(seconds) {
  if (!seconds) return '—';
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m ? `${m}m ${s}s` : `${s}s`;
}

function formatDate(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    + '  ' + d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}

function ChannelBadge({ channel }) {
  const label = CHANNELS[channel] || channel;
  const cls = channel === 'twilio'    ? 'badge-violet'
            : channel === 'whatsapp' ? 'badge-green'
            : 'badge-amber';
  return <span className={`badge ${cls}`}>{label}</span>;
}

function TranscriptRow({ entry }) {
  const isUser = entry.role === 'user';
  return (
    <div style={{
      display: 'flex',
      flexDirection: isUser ? 'row' : 'row-reverse',
      gap: 10,
      marginBottom: 10,
    }}>
      <div style={{
        width: 22, height: 22, borderRadius: '50%', flexShrink: 0, marginTop: 2,
        background: isUser ? 'rgba(255,255,255,0.08)' : 'rgba(139,124,248,0.18)',
        border: isUser ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(139,124,248,0.3)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 9, fontFamily: '"JetBrains Mono",monospace',
        color: isUser ? 'rgba(255,255,255,0.4)' : '#a78bfa',
        letterSpacing: '0.05em',
      }}>
        {isUser ? 'C' : 'E'}
      </div>
      <div style={{
        maxWidth: '72%',
        background: isUser ? 'rgba(255,255,255,0.04)' : 'rgba(139,124,248,0.08)',
        border: isUser ? '1px solid rgba(255,255,255,0.06)' : '1px solid rgba(139,124,248,0.15)',
        borderRadius: 10,
        padding: '8px 12px',
        fontSize: 12,
        color: isUser ? 'rgba(255,255,255,0.7)' : 'rgba(255,255,255,0.85)',
        lineHeight: 1.5,
      }}>
        {entry.text}
      </div>
    </div>
  );
}

function RecordingRow({ rec, onDelete }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <motion.div
      layout
      className="void-panel-hover"
      style={{ padding: '14px 18px', marginBottom: 8, cursor: 'default' }}
    >
      {/* Summary row */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        {/* Icon */}
        <div style={{
          width: 32, height: 32, borderRadius: 9, flexShrink: 0,
          background: 'rgba(139,124,248,0.1)', border: '1px solid rgba(139,124,248,0.2)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <Mic2 size={13} style={{ color: '#a78bfa' }} />
        </div>

        {/* Caller */}
        <div style={{ flex: '0 0 160px' }}>
          <p style={{ fontSize: 13, fontWeight: 500, color: 'rgba(255,255,255,0.85)', marginBottom: 1 }}>
            {rec.caller}
          </p>
          <p style={{ fontSize: 10, color: 'rgba(255,255,255,0.25)', fontFamily: '"JetBrains Mono",monospace', letterSpacing: '0.05em' }}>
            caller
          </p>
        </div>

        {/* Duration */}
        <div style={{ flex: '0 0 80px', display: 'flex', alignItems: 'center', gap: 5 }}>
          <Clock size={11} style={{ color: 'rgba(255,255,255,0.25)', flexShrink: 0 }} />
          <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.55)' }}>{formatDuration(rec.duration)}</span>
        </div>

        {/* Channel */}
        <div style={{ flex: '0 0 90px' }}>
          <ChannelBadge channel={rec.channel} />
        </div>

        {/* Turns */}
        <div style={{ flex: '0 0 70px' }}>
          <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.4)' }}>
            {rec.transcript.length} turns
          </span>
        </div>

        {/* Date */}
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 5 }}>
          <Calendar size={11} style={{ color: 'rgba(255,255,255,0.25)', flexShrink: 0 }} />
          <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.35)', fontFamily: '"JetBrains Mono",monospace' }}>
            {formatDate(rec.createdAt)}
          </span>
        </div>

        {/* Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
          {rec.transcript.length > 0 && (
            <button
              className="btn-ghost"
              style={{ padding: '5px 10px', fontSize: 11 }}
              onClick={() => setExpanded(v => !v)}
            >
              {expanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
              <span>{expanded ? 'Hide' : 'Transcript'}</span>
            </button>
          )}
          <button
            className="btn-danger"
            style={{ padding: '5px 10px', fontSize: 11 }}
            onClick={() => onDelete(rec.recordingId)}
          >
            <Trash2 size={11} />
          </button>
        </div>
      </div>

      {/* Transcript panel */}
      <AnimatePresence>
        {expanded && rec.transcript.length > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto', transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] } }}
            exit={{ opacity: 0, height: 0, transition: { duration: 0.25 } }}
            style={{ overflow: 'hidden' }}
          >
            <div style={{
              marginTop: 16,
              paddingTop: 14,
              borderTop: '1px solid rgba(255,255,255,0.045)',
              maxHeight: 360,
              overflowY: 'auto',
            }}>
              {rec.transcript.map((entry, i) => (
                <TranscriptRow key={i} entry={entry} />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export default function Recordings() {
  const [recordings, setRecordings] = useState([]);
  const [loading, setLoading]       = useState(true);
  const [error, setError]           = useState(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get('/recordings');
      setRecordings(res.data.recordings || []);
    } catch (err) {
      setError('Could not load recordings.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleDelete = async (id) => {
    try {
      await api.delete(`/recordings/${id}`);
      setRecordings(prev => prev.filter(r => r.recordingId !== id));
    } catch {
      // silent — recording may already be gone
    }
  };

  return (
    <motion.div {...PAGE} style={{ maxWidth: 1000, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 28 }}>
        <div>
          <p className="mono-label" style={{ marginBottom: 6 }}>Analytics</p>
          <h1 className="page-title">Call Recordings</h1>
          <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.35)', marginTop: 5 }}>
            Completed conversation logs from all channels.
          </p>
        </div>
        <button className="btn-ghost" onClick={load} disabled={loading} style={{ gap: 6 }}>
          <RefreshCw size={13} style={{ opacity: loading ? 0.4 : 0.7 }} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Stats strip */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 22 }}>
        {[
          { label: 'Total', value: recordings.length },
          { label: 'Phone',    value: recordings.filter(r => r.channel === 'twilio').length },
          { label: 'Browser',  value: recordings.filter(r => r.channel === 'browser').length },
          { label: 'WhatsApp', value: recordings.filter(r => r.channel === 'whatsapp').length },
        ].map(({ label, value }) => (
          <div key={label} className="void-panel" style={{ flex: 1, padding: '12px 16px' }}>
            <p className="hero-number" style={{ fontSize: '1.7rem', marginBottom: 2 }}>{value}</p>
            <p style={{ fontSize: 10, color: 'rgba(255,255,255,0.3)', fontFamily: '"JetBrains Mono",monospace', letterSpacing: '0.1em', textTransform: 'uppercase' }}>{label}</p>
          </div>
        ))}
      </div>

      {/* Content */}
      {loading && (
        <div style={{ textAlign: 'center', padding: '60px 0', color: 'rgba(255,255,255,0.25)', fontSize: 13 }}>
          Loading recordings…
        </div>
      )}

      {error && !loading && (
        <div className="void-panel" style={{ padding: 20, textAlign: 'center', color: '#f87171', fontSize: 13 }}>
          {error}
        </div>
      )}

      {!loading && !error && recordings.length === 0 && (
        <div className="void-panel" style={{ padding: '60px 20px', textAlign: 'center' }}>
          <Mic2 size={28} style={{ color: 'rgba(255,255,255,0.1)', margin: '0 auto 14px' }} />
          <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.3)' }}>No recordings yet.</p>
          <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.18)', marginTop: 6 }}>
            Recordings are created automatically when Twilio calls end.
          </p>
        </div>
      )}

      {!loading && !error && recordings.length > 0 && (
        <div>
          {/* Column headers */}
          <div style={{
            display: 'flex', alignItems: 'center', gap: 14,
            padding: '0 18px 8px',
            fontFamily: '"JetBrains Mono",monospace', fontSize: 9,
            letterSpacing: '0.1em', textTransform: 'uppercase',
            color: 'rgba(255,255,255,0.22)',
          }}>
            <div style={{ width: 32, flexShrink: 0 }} />
            <div style={{ flex: '0 0 160px' }}>Caller</div>
            <div style={{ flex: '0 0 80px' }}>Duration</div>
            <div style={{ flex: '0 0 90px' }}>Channel</div>
            <div style={{ flex: '0 0 70px' }}>Turns</div>
            <div style={{ flex: 1 }}>Date</div>
          </div>

          {recordings.map(rec => (
            <RecordingRow key={rec.recordingId} rec={rec} onDelete={handleDelete} />
          ))}
        </div>
      )}
    </motion.div>
  );
}
