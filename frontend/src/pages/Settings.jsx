import { useState } from 'react';
import { motion } from 'framer-motion';
import { Building2, Key, Bell, Shield, Save, Eye, EyeOff, CheckCircle } from 'lucide-react';
import GlassCard from '../components/GlassCard';
import PageHeader from '../components/PageHeader';

function Section({ title, icon: Icon, children, delay = 0 }) {
  return (
    <GlassCard className="p-6" delay={delay}>
      <div className="flex items-center gap-3 mb-5">
        <div className="w-8 h-8 rounded-xl flex items-center justify-center"
          style={{ background: 'rgba(99,102,241,0.12)', border: '1px solid rgba(99,102,241,0.2)' }}>
          <Icon size={15} className="text-indigo-400" />
        </div>
        <p className="section-title text-base">{title}</p>
      </div>
      <div className="divider mb-5" />
      {children}
    </GlassCard>
  );
}

function Field({ label, children, hint }) {
  return (
    <div className="mb-4 last:mb-0">
      <label className="label block mb-2">{label}</label>
      {children}
      {hint && <p className="text-xs text-white/28 mt-1.5">{hint}</p>}
    </div>
  );
}

function Toggle({ checked, onChange, label }) {
  return (
    <label className="flex items-center justify-between cursor-pointer group py-2">
      <span className="text-sm text-white/65 group-hover:text-white/80 transition-colors">{label}</span>
      <div
        className={`relative w-10 h-5 rounded-full transition-all duration-300 flex-shrink-0 ${checked ? 'bg-indigo-600' : 'bg-white/10'}`}
        onClick={() => onChange(!checked)}
        style={checked ? { boxShadow: '0 0 12px rgba(99,102,241,0.4)' } : {}}
      >
        <div
          className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all duration-300 ${checked ? 'left-5' : 'left-0.5'}`}
          style={{ boxShadow: '0 1px 4px rgba(0,0,0,0.3)' }}
        />
      </div>
    </label>
  );
}

export default function Settings() {
  const [saved, setSaved] = useState(false);
  const [showKey, setShowKey] = useState(false);
  const [company, setCompany] = useState({ name: 'AX AI Ventures', id: 'ax-ai-ventures', email: 'admin@axai.io' });
  const [notifs, setNotifs] = useState({ callEnd: true, newAgent: false, errors: true, summary: true });

  const save = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2200);
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>
      <PageHeader
        title="Settings"
        subtitle="Configure your AI Receptionist Builder workspace"
        actions={
          <button className="btn-primary" onClick={save}>
            {saved ? <><CheckCircle size={14} /> Saved!</> : <><Save size={14} /> Save Changes</>}
          </button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Company */}
        <Section title="Company" icon={Building2} delay={0.05}>
          <Field label="Company Name">
            <input className="input-field" value={company.name} onChange={e => setCompany(p => ({ ...p, name: e.target.value }))} />
          </Field>
          <Field label="Company ID" hint="Used as the default tenant identifier for agents.">
            <input className="input-field font-mono" value={company.id} onChange={e => setCompany(p => ({ ...p, id: e.target.value }))} />
          </Field>
          <Field label="Admin Email">
            <input className="input-field" type="email" value={company.email} onChange={e => setCompany(p => ({ ...p, email: e.target.value }))} />
          </Field>
        </Section>

        {/* API Keys */}
        <Section title="API Keys" icon={Key} delay={0.1}>
          <Field label="OpenAI API Key" hint="Required. Used for all GPT-4o-mini completions.">
            <div className="relative">
              <input
                className="input-field pr-10"
                type={showKey ? 'text' : 'password'}
                defaultValue="sk-proj-••••••••••••••••••••••••"
                readOnly
              />
              <button
                className="absolute right-3 top-1/2 -translate-y-1/2 text-white/35 hover:text-white/70 transition-colors"
                onClick={() => setShowKey(p => !p)}
              >
                {showKey ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </Field>
          <Field label="ElevenLabs API Key" hint="Optional. Required for text-to-speech voices.">
            <input className="input-field" type="password" placeholder="Not configured" readOnly style={{ cursor: 'not-allowed', opacity: 0.5 }} />
          </Field>
          <Field label="Twilio Auth Token" hint="Optional. Required for inbound phone calls.">
            <input className="input-field" type="password" placeholder="Not configured" readOnly style={{ cursor: 'not-allowed', opacity: 0.5 }} />
          </Field>
        </Section>

        {/* Notifications */}
        <Section title="Notifications" icon={Bell} delay={0.15}>
          <div className="space-y-0.5">
            <Toggle label="Notify when a call ends" checked={notifs.callEnd} onChange={v => setNotifs(p => ({ ...p, callEnd: v }))} />
            <div className="divider" />
            <Toggle label="Notify on new agent creation" checked={notifs.newAgent} onChange={v => setNotifs(p => ({ ...p, newAgent: v }))} />
            <div className="divider" />
            <Toggle label="Error and warning alerts" checked={notifs.errors} onChange={v => setNotifs(p => ({ ...p, errors: v }))} />
            <div className="divider" />
            <Toggle label="Auto-generate call summaries" checked={notifs.summary} onChange={v => setNotifs(p => ({ ...p, summary: v }))} />
          </div>
        </Section>

        {/* Security */}
        <Section title="Security & Access" icon={Shield} delay={0.2}>
          <Field label="API Rate Limit" hint="Max requests per minute. Authentication not yet implemented.">
            <input className="input-field" defaultValue="100" type="number" min="1" max="1000" />
          </Field>
          <Field label="Allowed Origins" hint="Comma-separated CORS origins. Matches ALLOWED_ORIGINS env var.">
            <input className="input-field font-mono text-xs" defaultValue="http://localhost:3000" />
          </Field>
          <div className="mt-4 p-4 rounded-xl" style={{ background: 'rgba(245,158,11,0.06)', border: '1px solid rgba(245,158,11,0.15)' }}>
            <div className="flex items-start gap-2.5">
              <Shield size={14} className="text-amber-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold text-amber-400 mb-1">Authentication not configured</p>
                <p className="text-xs text-white/40 leading-relaxed">
                  All API endpoints are currently public. Add bearer token auth before any external deployment.
                </p>
              </div>
            </div>
          </div>
        </Section>
      </div>

      {/* Footer */}
      <motion.div
        className="mt-6 flex items-center justify-between py-4 px-5 rounded-xl"
        style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.04)' }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
      >
        <div>
          <p className="text-xs text-white/25">AXAI Receptionist Builder · Backend v1.0.0</p>
          <p className="text-xs text-white/15 mt-0.5">Node.js · Express 5 · GPT-4o-mini · WebSocket</p>
        </div>
        <button className="btn-primary" onClick={save}>
          {saved ? <><CheckCircle size={14} /> Saved!</> : <><Save size={14} /> Save Changes</>}
        </button>
      </motion.div>
    </motion.div>
  );
}
