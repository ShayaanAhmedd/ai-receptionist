import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  LayoutDashboard, Bot, Phone, MessageSquare,
  MessageCircle, Mic2,
  Calendar, Table2, Users, Zap,
  Settings, Activity, BarChart2,
} from 'lucide-react';

const SYSTEM_NAV = [
  { path: '/',            label: 'Dashboard',   icon: LayoutDashboard },
  { path: '/agents',      label: 'Agents',      icon: Bot             },
  { path: '/calls',       label: 'Calls',       icon: Phone           },
  { path: '/transcripts', label: 'Transcripts', icon: MessageSquare   },
  { path: '/chat-test',   label: 'Chat Test',   icon: MessageCircle   },
  { path: '/voice-test',  label: 'Voice Test',  icon: Mic2            },
];

const ANALYTICS_NAV = [
  { path: '/recordings',  label: 'Recordings',  icon: BarChart2 },
];

const INTEGRATIONS_NAV = [
  { path: '/calendar',      label: 'Calendar',         icon: Calendar },
  { path: '/google-sheets', label: 'Google Sheets',    icon: Table2   },
  { path: '/crm',           label: 'CRM',              icon: Users    },
  { path: '/sms',           label: 'SMS',              icon: MessageCircle },
  { path: '/integrations',  label: 'All Integrations', icon: Zap      },
];

function NavGroup({ label, items, currentPath }) {
  return (
    <div className="mb-6">
      <p className="sys-label mb-3">{label}</p>
      <div className="flex flex-col gap-0.5">
        {items.map(({ path, label: l, icon: Icon }) => {
          const active = currentPath === path || (path !== '/' && currentPath.startsWith(path));
          return (
            <Link key={path} to={path} className={`nav-item${active ? ' active' : ''}`}>
              <Icon size={14} style={{ flexShrink: 0, opacity: active ? 0.9 : 0.55 }} />
              <span>{l}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

export default function Sidebar({ currentPath }) {
  return (
    <motion.aside
      className="sidebar-void h-full flex flex-col"
      style={{ width: 212, padding: '28px 12px 24px' }}
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
    >
      <div style={{ padding: '0 10px', marginBottom: 36 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 28, height: 28, borderRadius: 8,
            background: 'rgba(139,124,248,0.18)', border: '1px solid rgba(139,124,248,0.3)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
          }}>
            <Activity size={13} style={{ color: '#a78bfa' }} />
          </div>
          <div>
            <p style={{ fontSize: 13, fontWeight: 600, color: 'rgba(255,255,255,0.88)', letterSpacing: '-0.01em', lineHeight: 1.2 }}>AXAI</p>
            <p style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 9, color: 'rgba(255,255,255,0.25)', letterSpacing: '0.1em', textTransform: 'uppercase' }}>Receptionist</p>
          </div>
        </div>
      </div>

      <nav style={{ flex: 1, overflow: 'hidden auto' }}>
        <NavGroup label="System"       items={SYSTEM_NAV}       currentPath={currentPath} />
        <NavGroup label="Analytics"    items={ANALYTICS_NAV}    currentPath={currentPath} />
        <NavGroup label="Integrations" items={INTEGRATIONS_NAV} currentPath={currentPath} />
      </nav>

      <div>
        <div className="divider mb-4" />
        <Link to="/settings" className={`nav-item${currentPath === '/settings' ? ' active' : ''}`}>
          <Settings size={14} style={{ flexShrink: 0, opacity: 0.55 }} />
          <span>Settings</span>
        </Link>
        <p style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 9, color: 'rgba(255,255,255,0.15)', letterSpacing: '0.08em', padding: '14px 14px 0', textTransform: 'uppercase' }}>
          v1.0.0 · backend online
        </p>
      </div>
    </motion.aside>
  );
}
