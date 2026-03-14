import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageSquare, User, Bot, Clock, ChevronRight, Search } from 'lucide-react';
import GlassCard from '../components/GlassCard';
import PageHeader from '../components/PageHeader';
import { callsApi } from '../api';

const MOCK_SESSIONS = [
  { sessionId: 'ses_01', companyId: 'axiom-dental', status: 'ended', startTime: '2026-03-10T09:15:00Z', durationSeconds: 312 },
  { sessionId: 'ses_03', companyId: 'nova-clinic',  status: 'ended', startTime: '2026-03-10T08:44:00Z', durationSeconds: 88 },
  { sessionId: 'ses_04', companyId: 'axiom-dental', status: 'ended', startTime: '2026-03-09T14:22:00Z', durationSeconds: 540 },
  { sessionId: 'ses_05', companyId: 'nova-clinic',  status: 'ended', startTime: '2026-03-09T11:05:00Z', durationSeconds: 203 },
];

const MOCK_TRANSCRIPTS = {
  ses_01: [
    { role: 'assistant', text: 'Thank you for calling Axiom Dental. This is your AI receptionist. How can I help you today?', timestamp: '2026-03-10T09:15:04Z' },
    { role: 'user',      text: "Hi, I'd like to book an appointment for a teeth cleaning.", timestamp: '2026-03-10T09:15:18Z' },
    { role: 'assistant', text: "Of course! I'd be happy to help you schedule a cleaning. Our next available slot is Thursday at 2:30 PM or Friday at 10:00 AM. Which would work better for you?", timestamp: '2026-03-10T09:15:22Z' },
    { role: 'user',      text: 'Thursday at 2:30 works great.', timestamp: '2026-03-10T09:15:35Z' },
    { role: 'assistant', text: "Wonderful! I've noted Thursday at 2:30 PM for your teeth cleaning. Can I get your name and phone number to confirm the booking?", timestamp: '2026-03-10T09:15:38Z' },
    { role: 'user',      text: "Sure, it's Alex Johnson and my number is 555-0192.", timestamp: '2026-03-10T09:15:52Z' },
    { role: 'assistant', text: "Perfect, Alex. Your appointment is confirmed for Thursday at 2:30 PM. You'll receive a reminder 24 hours before. Is there anything else I can help you with?", timestamp: '2026-03-10T09:15:56Z' },
    { role: 'user',      text: "No, that's everything. Thanks!", timestamp: '2026-03-10T09:20:08Z' },
    { role: 'assistant', text: "You're welcome! We look forward to seeing you Thursday. Have a great day!", timestamp: '2026-03-10T09:20:12Z' },
  ],
  ses_03: [
    { role: 'assistant', text: 'Nova Health Clinic, how may I assist you?', timestamp: '2026-03-10T08:44:02Z' },
    { role: 'user',      text: "I need to know your operating hours.", timestamp: '2026-03-10T08:44:15Z' },
    { role: 'assistant', text: "We're open Monday through Friday from 8 AM to 6 PM, and Saturdays from 9 AM to 1 PM. We're closed on Sundays.", timestamp: '2026-03-10T08:44:18Z' },
    { role: 'user',      text: "Great, thank you.", timestamp: '2026-03-10T08:45:26Z' },
    { role: 'assistant', text: "Of course! Feel free to call back if you need anything else.", timestamp: '2026-03-10T08:45:28Z' },
  ],
};

function fmtTime(iso) {
  return new Date(iso).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}
function fmtDate(iso) {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}
function fmtDur(s) {
  if (!s) return '';
  const m = Math.floor(s / 60), sec = s % 60;
  return m > 0 ? `${m}m ${sec}s` : `${sec}s`;
}
function shortId(id) { return id.slice(-8); }

export default function Transcripts() {
  const [sessions, setSessions] = useState(MOCK_SESSIONS);
  const [selected, setSelected] = useState(MOCK_SESSIONS[0]);
  const [transcript, setTranscript] = useState(MOCK_TRANSCRIPTS['ses_01'] || []);
  const [search, setSearch] = useState('');
  const bottomRef = useRef(null);

  useEffect(() => {
    callsApi.list()
      .then(r => { if ((r.data.sessions || []).length) setSessions(r.data.sessions.filter(s => s.status === 'ended')); })
      .catch(() => {});
  }, []);

  const selectSession = async (s) => {
    setSelected(s);
    if (MOCK_TRANSCRIPTS[s.sessionId]) {
      setTranscript(MOCK_TRANSCRIPTS[s.sessionId]);
      return;
    }
    try {
      const r = await callsApi.transcript(s.sessionId);
      setTranscript(r.data.transcript || []);
    } catch {
      setTranscript([]);
    }
  };

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [transcript]);

  const filteredSessions = sessions.filter(s =>
    s.companyId?.toLowerCase().includes(search.toLowerCase()) ||
    s.sessionId?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}
      className="h-full flex flex-col"
    >
      <PageHeader
        title="Transcript Viewer"
        subtitle="Browse and review AI receptionist conversations"
      />

      <div className="flex gap-5 flex-1 min-h-0" style={{ height: 'calc(100vh - 180px)' }}>
        {/* Session list */}
        <div className="w-72 flex-shrink-0 flex flex-col gap-3">
          {/* Search */}
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
            <input
              className="input-field pl-9 py-2.5"
              placeholder="Search sessions…"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>

          <div className="flex-1 overflow-y-auto space-y-2 pr-1">
            {filteredSessions.map((s, i) => {
              const isActive = selected?.sessionId === s.sessionId;
              return (
                <motion.button
                  key={s.sessionId}
                  className="w-full text-left p-3.5 rounded-xl transition-all duration-200"
                  style={isActive
                    ? { background: 'rgba(99,102,241,0.14)', border: '1px solid rgba(99,102,241,0.3)' }
                    : { background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(255,255,255,0.06)' }
                  }
                  onClick={() => selectSession(s)}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.04 }}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-mono text-xs text-white/50">{shortId(s.sessionId)}</span>
                    {isActive && <ChevronRight size={12} className="text-indigo-400" />}
                  </div>
                  <p className="text-sm font-medium text-white/80 mb-1">{s.companyId}</p>
                  <div className="flex items-center gap-2 text-xs text-white/30">
                    <Clock size={10} />
                    <span>{fmtDate(s.startTime)}</span>
                    {s.durationSeconds && <span className="ml-auto text-white/20">{fmtDur(s.durationSeconds)}</span>}
                  </div>
                </motion.button>
              );
            })}
          </div>
        </div>

        {/* Transcript panel */}
        <div className="flex-1 glass-card flex flex-col overflow-hidden">
          {/* Header */}
          <div className="px-6 py-4 border-b border-white/[0.05] flex items-center gap-3 flex-shrink-0">
            <MessageSquare size={16} className="text-indigo-400" />
            <div>
              <p className="text-sm font-semibold text-white">
                {selected ? selected.companyId : 'Select a session'}
              </p>
              {selected && (
                <p className="text-xs text-white/35 mt-0.5">
                  {fmtDate(selected.startTime)} · {fmtDur(selected.durationSeconds)} · {transcript.length} messages
                </p>
              )}
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
            <AnimatePresence mode="wait">
              {transcript.length === 0 ? (
                <motion.div key="empty"
                  className="flex flex-col items-center justify-center h-full text-center"
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                >
                  <MessageSquare size={32} className="text-white/15 mb-3" />
                  <p className="text-white/30 text-sm">No transcript available</p>
                </motion.div>
              ) : (
                transcript.map((msg, i) => (
                  <motion.div
                    key={i}
                    className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.04 }}
                  >
                    {/* Avatar */}
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5 ${
                      msg.role === 'user'
                        ? 'bg-indigo-600/20 border border-indigo-500/20'
                        : 'bg-violet-600/20 border border-violet-500/20'
                    }`}>
                      {msg.role === 'user'
                        ? <User size={14} className="text-indigo-400" />
                        : <Bot size={14} className="text-violet-400" />
                      }
                    </div>
                    {/* Bubble */}
                    <div className={`max-w-[72%] ${msg.role === 'user' ? 'items-end' : 'items-start'} flex flex-col gap-1`}>
                      <div
                        className={`px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                          msg.role === 'user'
                            ? 'text-white/85 rounded-tr-sm'
                            : 'text-white/75 rounded-tl-sm'
                        }`}
                        style={msg.role === 'user'
                          ? { background: 'rgba(99,102,241,0.2)', border: '1px solid rgba(99,102,241,0.25)' }
                          : { background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }
                        }
                      >
                        {msg.text}
                      </div>
                      <span className="text-white/25 text-xs px-1">{fmtTime(msg.timestamp)}</span>
                    </div>
                  </motion.div>
                ))
              )}
            </AnimatePresence>
            <div ref={bottomRef} />
          </div>
        </div>
      </div>
    </motion.div>
  );
}
