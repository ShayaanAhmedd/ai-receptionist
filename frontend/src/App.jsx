import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import DashboardLayout from './layouts/DashboardLayout';
import Dashboard    from './pages/Dashboard';
import Agents       from './pages/Agents';
import Calls        from './pages/Calls';
import Transcripts  from './pages/Transcripts';
import ChatTest     from './pages/ChatTest';
import VoiceTest    from './pages/VoiceTest';
import Calendar     from './pages/Calendar';
import GoogleSheets from './pages/GoogleSheets';
import CRM          from './pages/CRM';
import SMS          from './pages/SMS';
import Integrations from './pages/Integrations';
import Settings     from './pages/Settings';
import Recordings  from './pages/Recordings';

export default function App() {
  return (
    <BrowserRouter>
      <DashboardLayout>
        <AnimatePresence mode="wait">
          <Routes>
            <Route path="/"              element={<Dashboard />} />
            <Route path="/agents"        element={<Agents />} />
            <Route path="/calls"         element={<Calls />} />
            <Route path="/transcripts"   element={<Transcripts />} />
            <Route path="/chat-test"     element={<ChatTest />} />
            <Route path="/voice-test"    element={<VoiceTest />} />
            <Route path="/calendar"      element={<Calendar />} />
            <Route path="/google-sheets" element={<GoogleSheets />} />
            <Route path="/crm"           element={<CRM />} />
            <Route path="/sms"           element={<SMS />} />
            <Route path="/integrations"  element={<Integrations />} />
            <Route path="/settings"      element={<Settings />} />
            <Route path="/recordings"    element={<Recordings />} />
          </Routes>
        </AnimatePresence>
      </DashboardLayout>
    </BrowserRouter>
  );
}
