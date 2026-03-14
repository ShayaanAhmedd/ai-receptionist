import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CheckCircle, AlertCircle, ExternalLink, Zap, MessageSquare,
  Calendar, Table2, Users, Phone, Mic, ArrowRight, Copy, Check,
  Loader2, ChevronDown, Unplug, Wifi,
} from 'lucide-react';
import PageHeader from '../components/PageHeader';
import { twilioIntegrationApi, googleCalendarApi } from '../api/index.js';

// ── Twilio card ───────────────────────────────────────────────────────────────

function TwilioCard() {
  const [phase, setPhase]             = useState('idle'); // idle | connecting | connected
  const [accountSid, setAccountSid]   = useState('');
  const [authToken, setAuthToken]     = useState('');
  const [error, setError]             = useState('');
  const [accountName, setAccountName] = useState('');
  const [numbers, setNumbers]         = useState([]);
  const [selectedNum, setSelectedNum] = useState('');
  const [webhookUrl, setWebhookUrl]   = useState('');
  const [copied, setCopied]           = useState(false);
  const [saving, setSaving]           = useState(false);

  // Restore state on mount in case backend was already connected
  useEffect(() => {
    twilioIntegrationApi.status()
      .then(({ data }) => {
        if (!data.connected) return;
        setAccountName(data.accountName || '');
        setWebhookUrl(data.webhookUrl || '');
        setSelectedNum(data.phoneNumber || '');
        setPhase('connected');
        return twilioIntegrationApi.numbers();
      })
      .then((res) => { if (res?.data?.numbers) setNumbers(res.data.numbers); })
      .catch(() => {});
  }, []);

  async function handleConnect(e) {
    e.preventDefault();
    setError('');
    if (!accountSid.trim() || !authToken.trim()) return setError('Both fields are required.');
    setPhase('connecting');
    try {
      const { data }    = await twilioIntegrationApi.connect(accountSid.trim(), authToken.trim());
      setAccountName(data.accountName || '');
      const numRes      = await twilioIntegrationApi.numbers();
      setNumbers(numRes.data.numbers || []);
      const statusRes   = await twilioIntegrationApi.status();
      setWebhookUrl(statusRes.data.webhookUrl || '');
      setPhase('connected');
    } catch (err) {
      setError(err.response?.data?.error || 'Invalid credentials. Check your Account SID and Auth Token.');
      setPhase('idle');
    }
  }

  async function handleSelectNumber(e) {
    const num   = e.target.value;
    const found = numbers.find((n) => n.phoneNumber === num);
    setSelectedNum(num);
    if (!num) return;
    setSaving(true);
    try { await twilioIntegrationApi.selectNumber(num, found?.sid); }
    finally { setSaving(false); }
  }

  async function handleDisconnect() {
    await twilioIntegrationApi.disconnect();
    setPhase('idle'); setAccountSid(''); setAuthToken('');
    setAccountName(''); setNumbers([]); setSelectedNum(''); setWebhookUrl(''); setError('');
  }

  function copyWebhook() {
    navigator.clipboard.writeText(webhookUrl).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  const connected = phase === 'connected';

  return (
    <motion.div
      className="glass-card p-5 flex flex-col gap-4 col-span-1 md:col-span-2 xl:col-span-2"
      initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }}
    >
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{ background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.2)' }}>
            <Phone size={18} style={{ color: '#ef4444' }} />
          </div>
          <div>
            <p className="text-sm font-semibold text-white leading-tight">Twilio</p>
            <p className="text-xs text-white/35 mt-0.5">Telephony</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {connected && (
            <button className="btn-ghost py-1.5 px-3 text-xs flex items-center gap-1.5" onClick={handleDisconnect}>
              <Unplug size={12} /> Disconnect
            </button>
          )}
          <span className={`badge ${connected ? 'badge-green' : 'badge-amber'} flex items-center gap-1`}>
            {connected ? <CheckCircle size={10} /> : <AlertCircle size={10} />}
            {connected ? 'Connected' : 'Not Connected'}
          </span>
        </div>
      </div>

      <p className="text-xs text-white/45 leading-relaxed">
        Handle inbound phone calls with your AI receptionist. Connect your Twilio account to route calls automatically.
      </p>

      <div className="divider" />

      {/* Body */}
      <AnimatePresence mode="wait">

        {phase === 'idle' && (
          <motion.form key="form" onSubmit={handleConnect}
            initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
            className="flex flex-col gap-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label className="mono-label text-white/40">Account SID</label>
                <input className="input-field text-sm" type="text" placeholder="ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                  value={accountSid} onChange={(e) => setAccountSid(e.target.value)} autoComplete="off" spellCheck={false} />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="mono-label text-white/40">Auth Token</label>
                <input className="input-field text-sm" type="password" placeholder="••••••••••••••••••••••••••••••••"
                  value={authToken} onChange={(e) => setAuthToken(e.target.value)} autoComplete="off" />
              </div>
            </div>
            {error && (
              <p className="text-xs text-red-400 flex items-center gap-1.5">
                <AlertCircle size={12} /> {error}
              </p>
            )}
            <button type="submit" className="btn-primary self-start flex items-center gap-2 text-sm"
              style={{ background: 'rgba(239,68,68,0.15)', borderColor: 'rgba(239,68,68,0.3)', color: '#ef4444', boxShadow: 'none' }}>
              <Wifi size={14} /> Connect Twilio
            </button>
          </motion.form>
        )}

        {phase === 'connecting' && (
          <motion.div key="connecting" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="flex items-center gap-3 py-2">
            <Loader2 size={16} className="text-indigo-400 animate-spin" />
            <span className="text-sm text-white/50">Verifying credentials…</span>
          </motion.div>
        )}

        {phase === 'connected' && (
          <motion.div key="connected"
            initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
            className="flex flex-col gap-4">
            {accountName && (
              <div className="flex items-center gap-2">
                <CheckCircle size={14} className="text-emerald-400" />
                <span className="text-xs text-white/60">Connected as <span className="text-white/90 font-medium">{accountName}</span></span>
              </div>
            )}

            {/* Number dropdown */}
            <div className="flex flex-col gap-1.5">
              <label className="mono-label text-white/40">Phone Number</label>
              <div className="relative">
                <select className="input-field text-sm w-full appearance-none pr-8"
                  value={selectedNum} onChange={handleSelectNumber}>
                  <option value="">— select a number —</option>
                  {numbers.map((n) => (
                    <option key={n.sid} value={n.phoneNumber}>{n.friendlyName || n.phoneNumber}</option>
                  ))}
                </select>
                <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30 pointer-events-none" />
                {saving && <Loader2 size={13} className="absolute right-8 top-1/2 -translate-y-1/2 text-indigo-400 animate-spin" />}
              </div>
              {numbers.length === 0 && <p className="text-xs text-white/35">No phone numbers found on this account.</p>}
            </div>

            {/* Webhook URL */}
            {webhookUrl && (
              <div className="flex flex-col gap-1.5">
                <label className="mono-label text-white/40">Webhook URL</label>
                <div className="flex items-center gap-2">
                  <div className="flex-1 input-field text-xs font-mono truncate select-all cursor-text"
                    style={{ color: 'rgba(255,255,255,0.55)' }}>
                    {webhookUrl}
                  </div>
                  <button className="btn-ghost py-2 px-3 text-xs flex items-center gap-1.5 flex-shrink-0" onClick={copyWebhook}>
                    {copied ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <p className="text-xs text-white/30 leading-relaxed">
                  Paste this URL into your Twilio phone number Voice webhook (POST) in the Twilio console.
                </p>
              </div>
            )}

            {/* Ready state */}
            {selectedNum && (
              <div className="flex items-center gap-3 p-3 rounded-xl"
                style={{ background: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.15)' }}>
                <CheckCircle size={15} className="text-emerald-400 flex-shrink-0" />
                <div>
                  <p className="text-xs font-semibold text-emerald-400">Ready to receive calls</p>
                  <p className="text-xs text-white/40 mt-0.5">
                    Calls to <span className="text-white/60">{selectedNum}</span> will route to Emma.
                  </p>
                </div>
              </div>
            )}
          </motion.div>
        )}

      </AnimatePresence>
    </motion.div>
  );
}

// ── Google Calendar card ──────────────────────────────────────────────────────

function GoogleCalendarCard() {
  const [phase, setPhase]   = useState('idle'); // idle | connected
  const [email, setEmail]   = useState('');
  const [searchParams, setSearchParams] = useSearchParams();

  // On mount: check backend status, and also handle post-OAuth redirect
  useEffect(() => {
    const googleParam = searchParams.get('google');

    // Always fetch live status first
    googleCalendarApi.status()
      .then(({ data }) => {
        if (data.connected) {
          setEmail(data.email || '');
          setPhase('connected');
        }
      })
      .catch(() => {})
      .finally(() => {
        // Clean up the query param so it doesn't persist in the URL
        if (googleParam) {
          setSearchParams((prev) => { prev.delete('google'); return prev; });
        }
      });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function handleConnect() {
    // Full browser redirect — Google OAuth requires a real redirect, not a fetch
    window.location.href = googleCalendarApi.authUrl();
  }

  async function handleDisconnect() {
    await googleCalendarApi.disconnect().catch(() => {});
    setPhase('idle');
    setEmail('');
  }

  const connected = phase === 'connected';

  return (
    <motion.div
      className="glass-card p-5 flex flex-col gap-4"
      initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 }}
    >
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{ background: 'rgba(59,130,246,0.12)', border: '1px solid rgba(59,130,246,0.2)' }}>
            <Calendar size={18} style={{ color: '#3b82f6' }} />
          </div>
          <div>
            <p className="text-sm font-semibold text-white leading-tight">Google Calendar</p>
            <p className="text-xs text-white/35 mt-0.5">Scheduling</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {connected && (
            <button className="btn-ghost py-1.5 px-3 text-xs flex items-center gap-1.5" onClick={handleDisconnect}>
              <Unplug size={12} /> Disconnect
            </button>
          )}
          <span className={`badge ${connected ? 'badge-green' : 'badge-amber'} flex items-center gap-1`}>
            {connected ? <CheckCircle size={10} /> : <AlertCircle size={10} />}
            {connected ? 'Connected' : 'Not Connected'}
          </span>
        </div>
      </div>

      <p className="text-xs text-white/45 leading-relaxed">
        Let Emma check availability and book appointments directly into Google Calendar during calls.
      </p>

      <div className="divider" />

      <AnimatePresence mode="wait">
        {!connected && (
          <motion.div key="idle"
            initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
            className="flex flex-col gap-3">
            <p className="text-xs text-white/35 leading-relaxed">
              Clicking below will open a Google sign-in window. Authorize calendar access to connect.
            </p>
            <button className="btn-primary self-start flex items-center gap-2 text-sm"
              style={{ background: 'rgba(59,130,246,0.15)', borderColor: 'rgba(59,130,246,0.3)', color: '#3b82f6', boxShadow: 'none' }}
              onClick={handleConnect}>
              <Calendar size={14} /> Connect Google Calendar
            </button>
          </motion.div>
        )}

        {connected && (
          <motion.div key="connected"
            initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
            className="flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <CheckCircle size={14} className="text-emerald-400" />
              <span className="text-xs text-white/60">
                Connected as <span className="text-white/90 font-medium">{email}</span>
              </span>
            </div>
            <div className="flex items-center gap-3 p-3 rounded-xl"
              style={{ background: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.15)' }}>
              <CheckCircle size={15} className="text-emerald-400 flex-shrink-0" />
              <div>
                <p className="text-xs font-semibold text-emerald-400">Calendar ready</p>
                <p className="text-xs text-white/40 mt-0.5">
                  Emma can check availability and book appointments during calls.
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

// ── Stub cards ────────────────────────────────────────────────────────────────

const STUB_INTEGRATIONS = [
  { id: 'elevenlabs',      name: 'ElevenLabs',       category: 'Text to Speech',  desc: 'Lifelike AI voices for your receptionist. Stream audio responses in real-time.',   icon: Mic,          color: '#6366f1', bg: 'rgba(99,102,241,0.12)',  border: 'rgba(99,102,241,0.2)',  badge: 'Coming Soon' },
  { id: 'google-sheets',   name: 'Google Sheets',    category: 'Data Export',     desc: 'Automatically log call data, transcripts and summaries to a spreadsheet.',         icon: Table2,       color: '#10b981', bg: 'rgba(16,185,129,0.12)',  border: 'rgba(16,185,129,0.2)',  badge: 'Planned' },
  { id: 'crm',             name: 'CRM Integration',  category: 'Customer Data',   desc: 'Sync caller information and call outcomes to HubSpot, Salesforce, or Pipedrive.',  icon: Users,        color: '#f59e0b', bg: 'rgba(245,158,11,0.12)',  border: 'rgba(245,158,11,0.2)', badge: 'Planned' },
  { id: 'sms',             name: 'SMS Notifications',category: 'Messaging',       desc: 'Send confirmation texts and follow-ups after AI receptionist calls.',               icon: MessageSquare,color: '#8b5cf6', bg: 'rgba(139,92,246,0.12)',  border: 'rgba(139,92,246,0.2)', badge: 'Planned' },
];

function StubCard({ intg, index }) {
  const Icon = intg.icon;
  const isAmber = intg.badge === 'Coming Soon';
  return (
    <motion.div className="glass-card p-5 flex flex-col gap-4"
      initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.18 + index * 0.05 }}>
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{ background: intg.bg, border: `1px solid ${intg.border}` }}>
            <Icon size={18} style={{ color: intg.color }} />
          </div>
          <div>
            <p className="text-sm font-semibold text-white leading-tight">{intg.name}</p>
            <p className="text-xs text-white/35 mt-0.5">{intg.category}</p>
          </div>
        </div>
        <span className={`badge ${isAmber ? 'badge-amber' : ''}`}
          style={!isAmber ? { background: 'rgba(255,255,255,0.05)', color: 'rgba(255,255,255,0.3)', border: '1px solid rgba(255,255,255,0.07)' } : {}}>
          {isAmber && <AlertCircle size={10} />} {intg.badge}
        </span>
      </div>
      <p className="text-xs text-white/45 leading-relaxed flex-1">{intg.desc}</p>
      <div className="divider" />
      <div className="flex items-center gap-2">
        <button className="btn-ghost flex-1 justify-center text-xs py-2" disabled>Connect</button>
        <button className="btn-ghost py-2 px-2.5 text-xs"><ExternalLink size={13} /></button>
      </div>
    </motion.div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function Integrations() {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>
      <PageHeader title="Integrations" subtitle="Connect your AI receptionist to external services and tools" />

      <motion.div className="glass-card p-5 mb-8 flex items-center gap-4"
        style={{ border: '1px solid rgba(99,102,241,0.2)', background: 'rgba(99,102,241,0.06)' }}
        initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
        <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{ background: 'rgba(99,102,241,0.2)', border: '1px solid rgba(99,102,241,0.3)' }}>
          <Zap size={18} className="text-indigo-400" fill="currentColor" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-white">Integration infrastructure is ready</p>
          <p className="text-xs text-white/40 mt-0.5">Connect Twilio to route real phone calls to Emma. More integrations coming soon.</p>
        </div>
        <button className="btn-ghost text-xs flex-shrink-0">View Docs <ArrowRight size={12} /></button>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        <TwilioCard />
        <GoogleCalendarCard />
        {STUB_INTEGRATIONS.map((intg, i) => <StubCard key={intg.id} intg={intg} index={i} />)}
      </div>
    </motion.div>
  );
}
