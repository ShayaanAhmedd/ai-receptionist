import { motion } from 'framer-motion';
import { Plus, AlertCircle } from 'lucide-react';
import GlassCard from '../components/GlassCard';
import PageHeader from '../components/PageHeader';

const DAYS  = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
const HOURS = ['09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00'];
const EVENTS = [
  { day: 1, hour: 1, label: 'Teeth Cleaning — Alex J.',  color: '#8b7cf8' },
  { day: 1, hour: 4, label: 'Consultation — M. Rivera',  color: '#5dade2' },
  { day: 3, hour: 2, label: 'Follow-up — J. Thompson',   color: '#34d399' },
  { day: 4, hour: 6, label: 'X-Ray — S. Chen',           color: '#fbbf24' },
];

export default function Calendar() {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5 }}>
      <PageHeader title="Calendar" subtitle="Appointments booked by your AI receptionist"
        actions={<button className="btn-primary"><Plus size={13} /> New Appointment</button>} />

      <GlassCard className="p-5 mb-5" delay={0.05}>
        <div style={{ display:'flex', alignItems:'center', gap:10, padding:'12px 16px', borderRadius:10, background:'rgba(93,173,226,0.06)', border:'1px solid rgba(93,173,226,0.15)' }}>
          <AlertCircle size={14} style={{ color:'#5dade2', flexShrink:0 }} />
          <div>
            <p style={{ fontSize:13, fontWeight:600, color:'rgba(255,255,255,0.75)' }}>Google Calendar integration is not yet connected</p>
            <p style={{ fontSize:12, color:'var(--text-muted)', marginTop:2 }}>Events shown are simulated. Connect Google Calendar in Integrations to sync real appointments.</p>
          </div>
        </div>
      </GlassCard>

      <GlassCard delay={0.1}>
        <div style={{ display:'grid', gridTemplateColumns:'64px repeat(7,1fr)', borderBottom:'1px solid var(--border)' }}>
          <div />
          {DAYS.map(d => (
            <div key={d} style={{ padding:'12px 8px', textAlign:'center' }}>
              <p style={{ fontFamily:'"JetBrains Mono",monospace', fontSize:10, color:'var(--text-muted)', letterSpacing:'0.1em', textTransform:'uppercase' }}>{d}</p>
            </div>
          ))}
        </div>
        {HOURS.map((h, hi) => (
          <div key={h} style={{ display:'grid', gridTemplateColumns:'64px repeat(7,1fr)', borderBottom: hi < HOURS.length-1 ? '1px solid rgba(255,255,255,0.025)' : 'none', minHeight:52 }}>
            <div style={{ padding:'14px 12px 0', fontFamily:'"JetBrains Mono",monospace', fontSize:10, color:'var(--text-muted)', letterSpacing:'0.06em' }}>{h}</div>
            {DAYS.map((_, di) => {
              const evt = EVENTS.find(e => e.day === di && e.hour === hi);
              return (
                <div key={di} style={{ padding:'6px 4px' }}>
                  {evt && (
                    <motion.div
                      style={{ background:`${evt.color}14`, border:`1px solid ${evt.color}30`, borderLeft:`2px solid ${evt.color}`, borderRadius:6, padding:'5px 8px', cursor:'pointer' }}
                      whileHover={{ background:`${evt.color}22` }}
                      transition={{ duration:0.2 }}
                    >
                      <p style={{ fontSize:11, color:evt.color, lineHeight:1.35, fontWeight:500 }}>{evt.label}</p>
                    </motion.div>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </GlassCard>
    </motion.div>
  );
}
