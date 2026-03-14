import { motion } from 'framer-motion';
import { AlertCircle, Phone, Clock } from 'lucide-react';
import GlassCard from '../components/GlassCard';
import PageHeader from '../components/PageHeader';

const CONTACTS = [
  { name:'Alex Johnson',   company:'axiom-dental', calls:3, last:'Mar 10, 09:15', status:'active'   },
  { name:'Maria Rivera',   company:'axiom-dental', calls:1, last:'Mar 10, 09:15', status:'active'   },
  { name:'James Thompson', company:'nova-clinic',  calls:2, last:'Mar 09, 14:22', status:'inactive' },
  { name:'Sophie Chen',    company:'nova-clinic',  calls:1, last:'Mar 09, 11:05', status:'active'   },
  { name:'Derek Moss',     company:'axiom-dental', calls:4, last:'Mar 08, 16:40', status:'inactive' },
];

export default function CRM() {
  return (
    <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} transition={{ duration:0.5 }}>
      <PageHeader title="CRM" subtitle="Caller profiles synced from AI receptionist conversations" />

      <GlassCard className="p-5 mb-5" delay={0.05}>
        <div style={{ display:'flex', alignItems:'center', gap:10, padding:'12px 16px', borderRadius:10, background:'rgba(245,158,11,0.06)', border:'1px solid rgba(245,158,11,0.15)' }}>
          <AlertCircle size={14} style={{ color:'#fbbf24', flexShrink:0 }} />
          <div>
            <p style={{ fontSize:13, fontWeight:600, color:'rgba(255,255,255,0.75)' }}>CRM integration is not yet connected</p>
            <p style={{ fontSize:12, color:'var(--text-muted)', marginTop:2 }}>Contacts shown are simulated. Connect HubSpot, Salesforce, or Pipedrive in Integrations.</p>
          </div>
        </div>
      </GlassCard>

      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(280px,1fr))', gap:14 }}>
        {CONTACTS.map((c, i) => (
          <motion.div key={c.name} className="void-panel-hover p-5"
            initial={{ opacity:0, y:12 }} animate={{ opacity:1, y:0 }} transition={{ delay:0.08+i*0.05 }}>
            <div style={{ display:'flex', alignItems:'center', gap:12, marginBottom:14 }}>
              <div style={{ width:38, height:38, borderRadius:10, background:'rgba(139,124,248,0.1)', border:'1px solid rgba(139,124,248,0.2)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:13, fontWeight:600, color:'#a78bfa', flexShrink:0 }}>
                {c.name.split(' ').map(n=>n[0]).join('')}
              </div>
              <div style={{ minWidth:0 }}>
                <p style={{ fontSize:13, fontWeight:600, color:'rgba(255,255,255,0.85)', whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>{c.name}</p>
                <p style={{ fontSize:11, color:'var(--text-muted)', marginTop:1 }}>{c.company}</p>
              </div>
              <span className={c.status==='active' ? 'badge badge-green' : 'badge'} style={c.status!=='active' ? { marginLeft:'auto', background:'rgba(255,255,255,0.04)', color:'rgba(255,255,255,0.25)', border:'1px solid rgba(255,255,255,0.07)' } : { marginLeft:'auto' }}>{c.status}</span>
            </div>
            <div className="divider mb-3" />
            <div style={{ display:'flex', gap:20 }}>
              <div>
                <p style={{ fontFamily:'"JetBrains Mono",monospace', fontSize:9, color:'var(--text-muted)', letterSpacing:'0.1em', textTransform:'uppercase', marginBottom:3 }}>Calls</p>
                <div style={{ display:'flex', alignItems:'center', gap:5 }}>
                  <Phone size={11} style={{ color:'var(--text-muted)' }} />
                  <span style={{ fontSize:13, fontWeight:600, color:'rgba(255,255,255,0.75)' }}>{c.calls}</span>
                </div>
              </div>
              <div>
                <p style={{ fontFamily:'"JetBrains Mono",monospace', fontSize:9, color:'var(--text-muted)', letterSpacing:'0.1em', textTransform:'uppercase', marginBottom:3 }}>Last Contact</p>
                <div style={{ display:'flex', alignItems:'center', gap:5 }}>
                  <Clock size={11} style={{ color:'var(--text-muted)' }} />
                  <span style={{ fontSize:11, color:'var(--text-secondary)' }}>{c.last}</span>
                </div>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}
