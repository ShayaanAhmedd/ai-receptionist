import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bot, Plus, Edit2, Trash2, Building2, Mic, Sparkles, RefreshCw } from 'lucide-react';
import GlassCard from '../components/GlassCard';
import PageHeader from '../components/PageHeader';
import Modal from '../components/Modal';
import { agentsApi } from '../api';

const VOICES = ['alloy', 'echo', 'fable', 'onyx', 'nova', 'shimmer', 'Rachel', 'Adam', 'Sarah', 'Josh', 'Arnold'];

const COLORS = [
  'rgba(99,102,241,0.2)', 'rgba(139,92,246,0.2)', 'rgba(59,130,246,0.2)',
  'rgba(16,185,129,0.2)', 'rgba(245,158,11,0.2)', 'rgba(236,72,153,0.2)',
];

const EMPTY_FORM = { companyId: '', name: '', voice: 'nova', systemPrompt: '' };

export default function Agents() {
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);

  const load = () => {
    setLoading(true);
    agentsApi.list()
      .then(r => setAgents(r.data.agents || []))
      .catch(() => setAgents([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const openCreate = () => { setEditing(null); setForm(EMPTY_FORM); setModalOpen(true); };
  const openEdit = (a) => {
    setEditing(a);
    setForm({ companyId: a.companyId, name: a.name, voice: a.voice, systemPrompt: a.systemPrompt });
    setModalOpen(true);
  };

  const save = async () => {
    if (!form.companyId || !form.name || !form.voice || !form.systemPrompt) return;
    setSaving(true);
    try {
      if (editing) {
        await agentsApi.update(editing.agentId, { name: form.name, voice: form.voice, systemPrompt: form.systemPrompt });
      } else {
        await agentsApi.create(form);
      }
      setModalOpen(false);
      load();
    } catch (e) {
      console.error(e);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id) => {
    setDeleting(id);
    try { await agentsApi.delete(id); load(); } catch (e) { console.error(e); } finally { setDeleting(null); }
  };

  const f = (k) => (e) => setForm(prev => ({ ...prev, [k]: e.target.value }));

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>
      <PageHeader
        title="Agent Builder"
        subtitle="Create and configure your AI receptionist personas"
        actions={
          <>
            <button className="btn-ghost" onClick={load}><RefreshCw size={14} /></button>
            <button className="btn-primary" onClick={openCreate}><Plus size={15} /> New Agent</button>
          </>
        }
      />

      {loading ? (
        <div className="flex items-center justify-center py-24">
          <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : agents.length === 0 ? (
        <GlassCard className="py-20 flex flex-col items-center justify-center text-center">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-5"
            style={{ background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.2)' }}>
            <Bot size={28} className="text-indigo-400" />
          </div>
          <p className="text-white/60 text-sm mb-4">No agents yet. Create your first AI receptionist.</p>
          <button className="btn-primary" onClick={openCreate}><Plus size={15} /> Create Agent</button>
        </GlassCard>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          <AnimatePresence>
            {agents.map((agent, i) => (
              <motion.div
                key={agent.agentId}
                className="glass-card-hover p-5 flex flex-col gap-4"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ delay: i * 0.05 }}
                layout
              >
                {/* Header */}
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                    style={{ background: COLORS[i % COLORS.length], border: '1px solid rgba(255,255,255,0.08)' }}>
                    <Bot size={18} className="text-white/80" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-white text-sm leading-tight truncate">{agent.name}</p>
                    <div className="flex items-center gap-1.5 mt-1">
                      <Building2 size={11} className="text-white/30" />
                      <span className="text-white/40 text-xs truncate">{agent.companyId}</span>
                    </div>
                  </div>
                  <span className="badge badge-violet">
                    <Sparkles size={10} /> active
                  </span>
                </div>

                {/* Voice */}
                <div className="flex items-center gap-2 px-3 py-2 rounded-lg" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)' }}>
                  <Mic size={13} className="text-indigo-400 flex-shrink-0" />
                  <span className="text-xs text-white/50">Voice</span>
                  <span className="text-xs text-white/80 ml-auto font-medium">{agent.voice}</span>
                </div>

                {/* Prompt preview */}
                <p className="text-xs text-white/35 leading-relaxed line-clamp-3 flex-1">
                  {agent.systemPrompt}
                </p>

                {/* Footer */}
                <div className="divider" />
                <div className="flex items-center justify-between">
                  <span className="text-white/25 text-xs">
                    {new Date(agent.createdAt).toLocaleDateString()}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button onClick={() => openEdit(agent)} className="btn-ghost py-1.5 px-2.5 text-xs">
                      <Edit2 size={13} /> Edit
                    </button>
                    <button
                      onClick={() => remove(agent.agentId)}
                      disabled={deleting === agent.agentId}
                      className="btn-danger py-1.5 px-2.5 text-xs"
                    >
                      {deleting === agent.agentId
                        ? <div className="w-3 h-3 border border-red-400 border-t-transparent rounded-full animate-spin" />
                        : <Trash2 size={13} />
                      }
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          {/* Add card */}
          <motion.button
            className="glass-card-hover p-5 flex flex-col items-center justify-center gap-3 min-h-[200px] w-full"
            style={{ border: '1px dashed rgba(99,102,241,0.25)' }}
            onClick={openCreate}
            whileHover={{ scale: 1.02 }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: agents.length * 0.05 + 0.1 }}
          >
            <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.2)' }}>
              <Plus size={18} className="text-indigo-400" />
            </div>
            <p className="text-sm text-white/35">Add Agent</p>
          </motion.button>
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Agent' : 'Create Agent'}>
        <div className="space-y-4">
          {!editing && (
            <div>
              <label className="label block mb-1.5">Company ID</label>
              <input className="input-field" placeholder="e.g. axiom-dental" value={form.companyId} onChange={f('companyId')} />
            </div>
          )}
          <div>
            <label className="label block mb-1.5">Agent Name</label>
            <input className="input-field" placeholder="e.g. Axiom Dental AI" value={form.name} onChange={f('name')} />
          </div>
          <div>
            <label className="label block mb-1.5">Voice</label>
            <select className="input-field" value={form.voice} onChange={f('voice')}>
              {VOICES.map(v => <option key={v} value={v} style={{ background: '#0c0c22' }}>{v}</option>)}
            </select>
          </div>
          <div>
            <label className="label block mb-1.5">System Prompt</label>
            <textarea className="input-field" rows={5} placeholder="You are a professional AI receptionist for…" value={form.systemPrompt} onChange={f('systemPrompt')} />
          </div>
          <div className="flex gap-2 pt-2">
            <button className="btn-ghost flex-1" onClick={() => setModalOpen(false)}>Cancel</button>
            <button className="btn-primary flex-1" onClick={save} disabled={saving}>
              {saving ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : (editing ? 'Save Changes' : 'Create Agent')}
            </button>
          </div>
        </div>
      </Modal>
    </motion.div>
  );
}
