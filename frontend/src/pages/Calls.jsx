import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Phone, PhoneOff, Clock, Calendar, RefreshCw, Filter } from 'lucide-react';
import GlassCard from '../components/GlassCard';
import StatCard from '../components/StatCard';
import PageHeader from '../components/PageHeader';
import { callsApi } from '../api';

const MOCK = [
  { sessionId: 'ses_01', agentId: 'a1', companyId: 'axiom-dental',  status: 'ended',  startTime: '2026-03-10T09:15:00Z', endTime: '2026-03-10T09:20:12Z', durationSeconds: 312 },
  { sessionId: 'ses_02', agentId: 'a2', companyId: 'stellar-law',   status: 'active', startTime: '2026-03-10T10:30:00Z', endTime: null, durationSeconds: null },
  { sessionId: 'ses_03', agentId: 'a3', companyId: 'nova-clinic',   status: 'ended',  startTime: '2026-03-10T08:44:00Z', endTime: '2026-03-10T08:45:28Z', durationSeconds: 88 },
  { sessionId: 'ses_04', agentId: 'a1', companyId: 'axiom-dental',  status: 'ended',  startTime: '2026-03-09T14:22:00Z', endTime: '2026-03-09T14:31:00Z', durationSeconds: 540 },
  { sessionId: 'ses_05', agentId: 'a3', companyId: 'nova-clinic',   status: 'ended',  startTime: '2026-03-09T11:05:00Z', endTime: '2026-03-09T11:08:23Z', durationSeconds: 203 },
  { sessionId: 'ses_06', agentId: 'a2', companyId: 'stellar-law',   status: 'ended',  startTime: '2026-03-08T16:10:00Z', endTime: '2026-03-08T16:14:45Z', durationSeconds: 285 },
];

function fmtDur(s) {
  if (s == null) return '—';
  const m = Math.floor(s / 60), sec = s % 60;
  return m > 0 ? `${m}m ${sec}s` : `${sec}s`;
}

function fmtDate(iso) {
  return new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function shortId(id) { return id.length > 12 ? id.slice(-8) : id; }

export default function Calls() {
  const [calls, setCalls] = useState(MOCK);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(false);

  const load = () => {
    setLoading(true);
    callsApi.list()
      .then(r => { if ((r.data.sessions || []).length) setCalls(r.data.sessions); })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const filtered = filter === 'all' ? calls : calls.filter(c => c.status === filter);
  const active = calls.filter(c => c.status === 'active').length;
  const ended = calls.filter(c => c.status === 'ended').length;
  const avgDur = calls.filter(c => c.durationSeconds).reduce((a, c, _, arr) => a + c.durationSeconds / arr.length, 0);

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>
      <PageHeader
        title="Calls Dashboard"
        subtitle="Track and monitor all receptionist call sessions"
        actions={
          <button className="btn-ghost" onClick={load}>
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
          </button>
        }
      />

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard title="Total Calls"    value={calls.length}    icon={Phone}    iconBg="rgba(59,130,246,0.15)"  delay={0} />
        <StatCard title="Active Now"     value={active}           icon={PhoneOff} iconBg="rgba(52,211,153,0.15)" delay={0.06} />
        <StatCard title="Completed"      value={ended}            icon={Clock}    iconBg="rgba(99,102,241,0.15)"  delay={0.12} />
        <StatCard title="Avg Duration"   value={fmtDur(Math.round(avgDur))} icon={Calendar} iconBg="rgba(245,158,11,0.15)" delay={0.18} />
      </div>

      {/* Filter bar */}
      <GlassCard className="p-1 flex gap-1 mb-5 w-fit" delay={0.2}>
        {['all', 'active', 'ended'].map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className="px-4 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wide transition-all duration-200"
            style={filter === f
              ? { background: 'rgba(99,102,241,0.2)', color: 'white', border: '1px solid rgba(99,102,241,0.3)' }
              : { color: 'rgba(255,255,255,0.38)', border: '1px solid transparent' }
            }
          >
            {f === 'all' ? `All (${calls.length})` : f === 'active' ? `Active (${active})` : `Ended (${ended})`}
          </button>
        ))}
      </GlassCard>

      {/* Table */}
      <GlassCard className="p-0 overflow-hidden" delay={0.24}>
        <div className="px-6 py-4 border-b border-white/[0.05] flex items-center gap-2">
          <Filter size={14} className="text-white/40" />
          <p className="section-title text-sm">Call Sessions</p>
          <span className="badge badge-blue ml-auto">{filtered.length} sessions</span>
        </div>

        {filtered.length === 0 ? (
          <div className="py-16 text-center text-white/30 text-sm">No sessions found</div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Session ID</th>
                <th>Company</th>
                <th>Status</th>
                <th>Duration</th>
                <th>Started</th>
                <th>Ended</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((c, i) => (
                <motion.tr
                  key={c.sessionId}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.26 + i * 0.04 }}
                >
                  <td>
                    <span className="font-mono text-xs bg-white/[0.05] px-2 py-1 rounded-md text-white/60">
                      {shortId(c.sessionId)}
                    </span>
                  </td>
                  <td className="text-white/55">{c.companyId}</td>
                  <td>
                    <span className={`badge ${c.status === 'active' ? 'badge-green' : 'badge-blue'}`}>
                      {c.status === 'active' && <span className="status-dot active" />}
                      {c.status}
                    </span>
                  </td>
                  <td className="font-mono text-sm text-white/65">{fmtDur(c.durationSeconds)}</td>
                  <td className="text-white/40 text-xs">{fmtDate(c.startTime)}</td>
                  <td className="text-white/40 text-xs">{c.endTime ? fmtDate(c.endTime) : <span className="text-emerald-400/60">ongoing</span>}</td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        )}
      </GlassCard>
    </motion.div>
  );
}
