import { motion } from 'framer-motion';

export default function StatCard({ label, value, sub, accent = false, delay = 0 }) {
  return (
    <motion.div
      className="void-panel p-5"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      <p className="mono-label mb-4">{label}</p>
      <p className="hero-number" style={accent ? { color: 'var(--accent)' } : {}}>{value}</p>
      {sub && <p style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 11, color: 'var(--text-muted)', marginTop: 10, letterSpacing: '0.04em' }}>{sub}</p>}
    </motion.div>
  );
}
