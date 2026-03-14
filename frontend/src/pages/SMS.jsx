import { motion } from 'framer-motion';
import { AlertCircle, CheckCircle, Clock } from 'lucide-react';
import GlassCard from '../components/GlassCard';
import PageHeader from '../components/PageHeader';

const MESSAGES = [
  { to:'+1 555-019-2', body:'Hi Alex! Your appointment at Axiom Dental is confirmed for Thursday at 2:30 PM. Reply STOP to opt out.', time:'Mar 10, 09:16', status:'delivered' },
  { to:'+1 555-347-8', body:'Hi Maria! Our operating hours are Mon-Fri 8AM-6PM, Sat 9AM-1PM. Call us anytime!',                      time:'Mar 10, 08:45', status:'delivered' },
  { to:'+1 555-882-1', body:'Hi James! Your follow-up has been scheduled for Thursday at 10:00 AM.',                                  time:'Mar 09, 14:23', status:'failed'    },
  { to:'+1 555-611-3', body:'Thank you for calling Nova Clinic! We look forward to seeing you. Have a great day!',                    time:'Mar 09, 11:06', status:'delivered' },
];

export default function SMS() {
  return (
    <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} transition={{ duration:0.5 }}>
      <PageHeader title="SMS" subtitle="Automated follow-up messages sent after AI receptionist calls" />

      <GlassCard className="p-5 mb-5" delay={0.05}>
        <div style={{ display:'flex', alignItems:'center', gap:10, padding:'12px 16px', borderRadius:10, background:'rgba(139,92,246,0.06)', border:'1px solid rgba(139,92,246,0.15)' }}>
          <AlertCircle size={14} style={{ color:'#a78bfa', flexShrink:0 }} />
          <div>
            <p style={{ fontSize:13, fontWeight:600, color:'rgba(255,255,255,0.75)' }}>Twilio SMS is not yet connected</p>
            <p style={{ fontSize:12, color:'var(--text-muted)', marginTop:2 }}>Messages shown are simulated. Connect Twilio in Integrations to enable SMS sending.</p>
          </div>
        </div>
      </GlassCard>

      <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:14, marginBottom:20 }}>
        {[
          { label:'Total Sent', value:'4',  sub:'this week'      },
          { label:'Delivered',  value:'3',  sub:'75% rate', accent:true },
          { label:'Failed',     value:'1',  sub:'review needed'  },
        ].map((s,i) => (
          <motion.div key={s.label} className="void-panel p-5"
            initial={{ opacity:0, y:10 }} animate={{ opacity:1, y:0 }} transition={{ delay:0.08+i*0.04 }}>
            <p className="mono-label mb-4">{s.label}</p>
            <p className="hero-number" style={s.accent ? { color:'var(--accent)' } : {}}>{s.value}</p>
            <p style={{ fontFamily:'"JetBrains Mono",monospace', fontSize:11, color:'var(--text-muted)', marginTop:8 }}>{s.sub}</p>
          </motion.div>
        ))}
      </div>

      <GlassCard delay={0.2}>
        <div style={{ padding:'16px 20px', borderBottom:'1px solid var(--border)' }}>
          <p className="section-title" style={{ fontSize:13 }}>Message Log</p>
        </div>
        {MESSAGES.map((m,i) => (
          <motion.div key={i}
            style={{ padding:'14px 20px', borderBottom: i<MESSAGES.length-1 ? '1px solid rgba(255,255,255,0.025)':'none', display:'flex', gap:14, alignItems:'flex-start' }}
            initial={{ opacity:0 }} animate={{ opacity:1 }} transition={{ delay:0.22+i*0.05 }}>
            <div style={{ width:32, height:32, borderRadius:9, background: m.status==='delivered'?'rgba(52,211,153,0.08)':'rgba(248,113,113,0.08)', border:`1px solid ${m.status==='delivered'?'rgba(52,211,153,0.18)':'rgba(248,113,113,0.18)'}`, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0, marginTop:1 }}>
              {m.status==='delivered' ? <CheckCircle size={13} style={{ color:'#34d399' }} /> : <AlertCircle size={13} style={{ color:'#f87171' }} />}
            </div>
            <div style={{ flex:1, minWidth:0 }}>
              <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:4 }}>
                <p style={{ fontFamily:'"JetBrains Mono",monospace', fontSize:11, color:'#8b7cf8' }}>{m.to}</p>
                <span className={`badge ${m.status==='delivered'?'badge-green':'badge-red'}`}>{m.status}</span>
                <span style={{ display:'flex', alignItems:'center', gap:4, fontSize:11, color:'var(--text-muted)', marginLeft:'auto' }}><Clock size={10} />{m.time}</span>
              </div>
              <p style={{ fontSize:12, color:'var(--text-secondary)', lineHeight:1.5 }}>{m.body}</p>
            </div>
          </motion.div>
        ))}
      </GlassCard>
    </motion.div>
  );
}
