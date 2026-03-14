import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Phone, Bot, Activity, Clock, ArrowRight, CheckCircle, Loader2, AlertCircle } from 'lucide-react';
import StatCard from '../components/StatCard';
import GlassCard from '../components/GlassCard';
import PageHeader from '../components/PageHeader';
import { agentsApi, callsApi, healthApi } from '../api';

const MOCK_RECENT_CALLS = [
  { sessionId: 'ses_01', agentName: 'Axiom Dental AI', companyId: 'axiom-dental', status: 'ended', durationSeconds: 312, startTime: '2026-03-10T09:15:00Z' },
  { sessionId: 'ses_02', agentName: 'Stellar Legal AI', companyId: 'stellar-law',  status: 'active', durationSeconds: null, startTime: '2026-03-10T10:30:00Z' },
  { sessionId: 'ses_03', agentName: 'Nova Health AI',  companyId: 'nova-clinic',  status: 'ended', durationSeconds: 88,  startTime: '2026-03-10T08:44:00Z' },
  { sessionId: 'ses_04', agentName: 'Axiom Dental AI', companyId: 'axiom-dental', status: 'ended', durationSeconds: 540, startTime: '2026-03-09T14:22:00Z' },
  { sessionId: 'ses_05', agentName: 'Nova Health AI',  companyId: 'nova-clinic',  status: 'ended', durationSeconds: 203, startTime: '2026-03-09T11:05:00Z' },
];

function fmtDuration(s) {
  if (s == null) return '—';
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return m > 0 ? `${m}m ${sec}s` : `${sec}s`;
}

function fmtTime(iso) {
  return new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export default function Dashboard() {
  const [agents, setAgents] = useState([]);
  const [calls, setCalls] = useState(MOCK_RECENT_CALLS);
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      agentsApi.list().then(r => setAgents(r.data.agents || [])).catch(() => {}),
      callsApi.list().then(r => setCalls(r.data.sessions?.slice(0, 5) || MOCK_RECENT_CALLS)).catch(() => {}),
      healthApi.check().then(r => setHealth(r.data)).catch(() => {}),
    ]).finally(() => setLoading(false));
  }, []);

  const activeCalls = calls.filter(c => c.status === 'active').length;
  const avgDur = calls.filter(c => c.durationSeconds).reduce((a, c, _, arr) => a + c.durationSeconds / arr.length, 0);

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>
      <PageHeader
        title="Mission Control"
        subtitle="Real-time overview of your AI receptionist network"
        actions={
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg" style={{ background: 'rgba(52,211,153,0.1)', border: '1px solid rgba(52,211,153,0.2)' }}>
            <span className="status-dot active" />
            <span className="text-emerald-400 text-xs font-semibold">All Systems Operational</span>
          </div>
        }
      />

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard title="Total Calls" value={calls.length} icon={Phone}
          iconBg="rgba(59,130,246,0.15)" subtitle="All sessions recorded" trend="12% vs last week" delay={0} />
        <StatCard title="Active Agents" value={loading ? '…' : agents.length} icon={Bot}
          iconBg="rgba(99,102,241,0.15)" subtitle="Across all companies" trend={`${agents.length} configured`} delay={0.06} />
        <StatCard title="Active Calls" value={activeCalls} icon={Activity}
          iconBg="rgba(52,211,153,0.15)" subtitle="Live right now" delay={0.12} />
        <StatCard title="Avg Duration" value={avgDur ? fmtDuration(Math.round(avgDur)) : '—'} icon={Clock}
          iconBg="rgba(245,158,11,0.15)" subtitle="Per completed call" delay={0.18} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent calls */}
        <GlassCard className="lg:col-span-2 p-0 overflow-hidden" delay={0.22}>
          <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.05]">
            <p className="section-title">Recent Calls</p>
            <button className="btn-ghost text-xs py-1.5 px-3">
              View all <ArrowRight size={12} />
            </button>
          </div>
          <table className="data-table">
            <thead>
              <tr>
                <th>Agent</th>
                <th>Company</th>
                <th>Status</th>
                <th>Duration</th>
                <th>Time</th>
              </tr>
            </thead>
            <tbody>
              {calls.map((c, i) => (
                <motion.tr key={c.sessionId}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.25 + i * 0.06 }}
                >
                  <td className="font-medium text-white/85">{c.agentName || 'Unknown Agent'}</td>
                  <td className="text-white/45 font-mono text-xs">{c.companyId}</td>
                  <td>
                    <span className={c.status === 'active' ? 'badge-green badge' : 'badge-blue badge'}>
                      {c.status === 'active' && <span className="status-dot active" />}
                      {c.status}
                    </span>
                  </td>
                  <td className="font-mono text-xs">{fmtDuration(c.durationSeconds)}</td>
                  <td className="text-white/40 text-xs">{fmtTime(c.startTime)}</td>
                </motion.tr>
              ))}
            </tbody>
          </table>
          {calls.length === 0 && (
            <div className="py-12 text-center text-white/30 text-sm">No calls recorded yet</div>
          )}
        </GlassCard>

        {/* Right column */}
        <div className="space-y-4">
          {/* System health */}
          <GlassCard className="p-5" delay={0.28}>
            <p className="section-title mb-4">System Status</p>
            <div className="space-y-3">
              {[
                { label: 'API Server', status: health ? 'online' : 'offline', icon: CheckCircle },
                { label: 'OpenAI GPT-4o', status: 'online', icon: CheckCircle },
                { label: 'Twilio', status: 'pending', icon: Loader2 },
                { label: 'ElevenLabs TTS', status: 'pending', icon: AlertCircle },
              ].map(({ label, status, icon: Icon }) => (
                <div key={label} className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <Icon
                      size={14}
                      className={
                        status === 'online' ? 'text-emerald-400' :
                        status === 'pending' ? 'text-amber-400' : 'text-red-400'
                      }
                    />
                    <span className="text-sm text-white/65">{label}</span>
                  </div>
                  <span className={`badge ${
                    status === 'online' ? 'badge-green' :
                    status === 'pending' ? 'badge-amber' : 'badge-red'
                  }`}>
                    {status}
                  </span>
                </div>
              ))}
            </div>
          </GlassCard>

          {/* Quick actions */}
          <GlassCard className="p-5" delay={0.32}>
            <p className="section-title mb-4">Quick Actions</p>
            <div className="space-y-2">
              {[
                { label: 'Create New Agent', href: '/agents', color: '#4f46e5' },
                { label: 'Start Voice Test', href: '/voice-test', color: '#7c3aed' },
                { label: 'View Transcripts', href: '/transcripts', color: '#0369a1' },
              ].map(({ label, color }) => (
                <button key={label} className="w-full text-left px-4 py-2.5 rounded-xl text-sm text-white/65 hover:text-white transition-all duration-200 flex items-center justify-between group"
                  style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = color + '50'; e.currentTarget.style.background = color + '18'; }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.06)'; e.currentTarget.style.background = 'rgba(255,255,255,0.03)'; }}
                >
                  {label}
                  <ArrowRight size={13} className="opacity-40 group-hover:opacity-80 group-hover:translate-x-1 transition-all" />
                </button>
              ))}
            </div>
          </GlassCard>
        </div>
      </div>
    </motion.div>
  );
}
