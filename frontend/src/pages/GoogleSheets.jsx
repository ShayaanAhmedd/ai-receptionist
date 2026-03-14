import { motion } from 'framer-motion';
import { Table2, AlertCircle, Download } from 'lucide-react';
import GlassCard from '../components/GlassCard';
import PageHeader from '../components/PageHeader';

const COLUMNS = ['Session ID','Company','Date','Duration','Messages','Outcome'];
const ROWS = [
  ['ses_01','axiom-dental','Mar 10, 09:15','5m 12s','9','Appointment booked'],
  ['ses_03','nova-clinic', 'Mar 10, 08:44','1m 28s','5','Info provided'],
  ['ses_04','axiom-dental','Mar 09, 14:22','9m 00s','14','Appointment booked'],
  ['ses_05','nova-clinic', 'Mar 09, 11:05','3m 23s','7','Transferred to staff'],
];

export default function GoogleSheets() {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5 }}>
      <PageHeader title="Google Sheets" subtitle="Call data automatically exported to your spreadsheet"
        actions={<button className="btn-ghost"><Download size={13} /> Export CSV</button>} />

      <GlassCard className="p-5 mb-5" delay={0.05}>
        <div style={{ display:'flex', alignItems:'center', gap:10, padding:'12px 16px', borderRadius:10, background:'rgba(16,185,129,0.06)', border:'1px solid rgba(16,185,129,0.15)' }}>
          <AlertCircle size={14} style={{ color:'#34d399', flexShrink:0 }} />
          <div>
            <p style={{ fontSize:13, fontWeight:600, color:'rgba(255,255,255,0.75)' }}>Google Sheets integration is not yet connected</p>
            <p style={{ fontSize:12, color:'var(--text-muted)', marginTop:2 }}>Data shown is simulated. Connect Google Sheets in Integrations to enable auto-export.</p>
          </div>
        </div>
      </GlassCard>

      <GlassCard delay={0.1}>
        <div style={{ padding:'16px 20px', borderBottom:'1px solid var(--border)', display:'flex', alignItems:'center', gap:10 }}>
          <Table2 size={14} style={{ color:'#34d399' }} />
          <p style={{ fontSize:13, fontWeight:600, color:'rgba(255,255,255,0.75)' }}>Calls Log</p>
          <span style={{ fontFamily:'"JetBrains Mono",monospace', fontSize:10, color:'var(--text-muted)', marginLeft:4 }}>{ROWS.length} rows</span>
        </div>
        <div style={{ overflowX:'auto' }}>
          <table className="data-table">
            <thead><tr>{COLUMNS.map(c => <th key={c}>{c}</th>)}</tr></thead>
            <tbody>
              {ROWS.map((row, i) => (
                <motion.tr key={i} initial={{ opacity:0 }} animate={{ opacity:1 }} transition={{ delay:0.1 + i*0.04 }}>
                  {row.map((cell, j) => (
                    <td key={j} style={j===0 ? { fontFamily:'"JetBrains Mono",monospace', fontSize:11, color:'#8b7cf8' } : {}}>
                      {j===5 ? <span className="badge badge-green">{cell}</span> : cell}
                    </td>
                  ))}
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      </GlassCard>
    </motion.div>
  );
}
