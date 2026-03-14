import { motion } from 'framer-motion';

export default function GlassCard({ children, className = '', delay = 0, hover = false, style = {} }) {
  return (
    <motion.div
      className={`${hover ? 'void-panel-hover' : 'void-panel'} ${className}`}
      style={style}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
