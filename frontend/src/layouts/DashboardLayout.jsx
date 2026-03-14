import { useLocation } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import Starfield from '../animations/Starfield';

export default function DashboardLayout({ children }) {
  const location = useLocation();
  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden', background: '#050505', position: 'relative' }}>
      <div style={{
        position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none',
        background: 'radial-gradient(ellipse 80% 60% at 50% -10%, rgba(139,124,248,0.04) 0%, transparent 70%)',
      }} />
      <Starfield />
      <div style={{ position: 'relative', zIndex: 20, flexShrink: 0 }}>
        <Sidebar currentPath={location.pathname} />
      </div>
      <main style={{ flex: 1, overflowY: 'auto', position: 'relative', zIndex: 10, padding: '32px 36px', minWidth: 0 }}>
        {children}
      </main>
    </div>
  );
}
