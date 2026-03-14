import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Mic, MicOff, Trash2 } from 'lucide-react';
import GlassCard from '../components/GlassCard';
import PageHeader from '../components/PageHeader';
import { voiceApi } from '../api';
import api from '../api';

const WS_URL = 'ws://localhost:5000';

export default function ChatTest() {
  const [sessionId, setSessionId]     = useState(null);
  const [wsStatus, setWsStatus]       = useState('disconnected');
  const [messages, setMessages]       = useState([]);
  const [input, setInput]             = useState('');
  const [streamBuffer, setStreamBuffer] = useState('');
  const [streaming, setStreaming]     = useState(false);
  const [creating, setCreating]       = useState(false);
  const [recording, setRecording]     = useState(false);
  const [transcribing, setTranscribing] = useState(false);

  const wsRef            = useRef(null);
  const bottomRef        = useRef(null);
  const inputRef         = useRef(null);
  const mediaRecorderRef = useRef(null);
  const chunksRef        = useRef([]);
  const sessionIdRef     = useRef(null);
  const streamingRef     = useRef(false);

  useEffect(() => { sessionIdRef.current = sessionId; }, [sessionId]);
  useEffect(() => { streamingRef.current = streaming;  }, [streaming]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streamBuffer]);

  useEffect(() => {
    return () => {
      wsRef.current?.close();
      stopMediaTracks();
    };
  }, []);

  const stopMediaTracks = () => {
    mediaRecorderRef.current?.stream?.getTracks().forEach(t => t.stop());
  };

  const connectWs = useCallback((sid) => {
    if (wsRef.current) { wsRef.current.close(); wsRef.current = null; }
    setWsStatus('connecting');

    const ws = new WebSocket(`${WS_URL}?sessionId=${sid}`);
    wsRef.current = ws;

    ws.onopen = () => setWsStatus('connected');

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);

        if (data.type === 'voice_token') {
          setStreamBuffer(prev => prev + (data.token || ''));
        }
        if (data.type === 'voice_reply') {
          setMessages(prev => [...prev, {
            role: 'assistant',
            text: data.reply,
            timestamp: data.timestamp || new Date().toISOString(),
          }]);
          setStreamBuffer('');
          setStreaming(false);
        }
        if (data.type === 'voice_error') {
          setMessages(prev => [...prev, {
            role: 'system',
            text: data.error || 'Server error',
            timestamp: new Date().toISOString(),
          }]);
          setStreaming(false);
          setStreamBuffer('');
        }
      } catch (err) {
        console.error('WS parse error:', err);
      }
    };

    ws.onerror = () => setWsStatus('error');
    ws.onclose = () => { setWsStatus('disconnected'); wsRef.current = null; };
  }, []);

  const createSession = async () => {
    setCreating(true);
    try {
      const res = await voiceApi.createSession();
      const sid = res.data.sessionId;
      setSessionId(sid);
      setMessages([]);
      setStreamBuffer('');
      connectWs(sid);
    } catch (err) {
      console.error(err);
      setWsStatus('error');
    } finally {
      setCreating(false);
    }
  };

  const endSession = () => {
    wsRef.current?.close();
    stopMediaTracks();
    setRecording(false);
    setSessionId(null);
    setMessages([]);
    setStreamBuffer('');
    setStreaming(false);
    setWsStatus('disconnected');
  };

  // Core send — reused by text input and voice transcription
  const sendText = (text) => {
    if (!text || !sessionIdRef.current || wsRef.current?.readyState !== WebSocket.OPEN || streamingRef.current) return;
    setMessages(prev => [...prev, { role: 'user', text, timestamp: new Date().toISOString() }]);
    setInput('');
    setStreaming(true);
    wsRef.current.send(JSON.stringify({ type: 'voice', sessionId: sessionIdRef.current, text }));
    inputRef.current?.focus();
  };

  const send = () => sendText(input.trim());

  const onKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
  };

  // ── Voice note recording ───────────────────────────────────────
  const startRecording = async () => {
    if (recording || transcribing || streaming) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      chunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      recorder.onstop = async () => {
        stream.getTracks().forEach(t => t.stop());
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        await transcribeAndSend(blob);
      };

      recorder.start();
      setRecording(true);
    } catch (err) {
      console.error('Mic access denied:', err);
    }
  };

  const stopRecording = () => {
    mediaRecorderRef.current?.stop();
    setRecording(false);
  };

  const transcribeAndSend = async (blob) => {
    setTranscribing(true);
    try {
      const form = new FormData();
      form.append('audio', blob, 'audio.webm');
      const res = await api.post('/transcribe', form);
      const text = res.data.text?.trim();
      if (text) sendText(text);
    } catch (err) {
      console.error('Transcription error:', err);
    } finally {
      setTranscribing(false);
    }
  };

  const toggleMic = () => {
    if (recording) stopRecording();
    else startRecording();
  };

  const micDisabled = !sessionId || streaming || transcribing;
  const sendDisabled = !sessionId || streaming || wsStatus !== 'connected';

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col h-full">
      <PageHeader
        title="Chat Test"
        subtitle="Test your AI receptionist via text and voice notes"
      />

      <div className="flex gap-5 h-full" style={{ minHeight: 0 }}>

        {/* Sidebar */}
        <GlassCard className="p-5 flex-shrink-0" style={{ width: 220 }}>
          <p className="mono-label mb-4">Session</p>

          {sessionId ? (
            <>
              <div style={{ marginBottom: 12 }}>
                <p style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>Session ID</p>
                <p style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 11, color: '#8b7cf8', wordBreak: 'break-all' }}>
                  {sessionId.slice(-16)}
                </p>
              </div>

              <div style={{ marginBottom: 16 }}>
                <p style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>WebSocket</p>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <div className={`signal ${
                    wsStatus === 'connected' ? 'signal-green' :
                    wsStatus === 'connecting' ? 'signal-amber' :
                    'signal-red'
                  }`} />
                  <span style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                    {wsStatus}
                  </span>
                </div>
              </div>

              <button className="btn-danger w-full" onClick={endSession}>
                <Trash2 size={12} /> End Session
              </button>
            </>
          ) : (
            <button className="btn-primary w-full" onClick={createSession} disabled={creating}>
              {creating ? 'Creating...' : 'Start Session'}
            </button>
          )}

          {transcribing && (
            <div style={{ marginTop: 16, padding: '8px 10px', borderRadius: 8, background: 'rgba(251,191,36,0.06)', border: '1px solid rgba(251,191,36,0.15)' }}>
              <p style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 10, color: '#fbbf24', letterSpacing: '0.06em', textTransform: 'uppercase' }}>Transcribing...</p>
            </div>
          )}
        </GlassCard>

        {/* Chat panel */}
        <div className="flex-1 flex flex-col glass-card" style={{ minWidth: 0, minHeight: 0 }}>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <AnimatePresence>
              {messages.map((msg, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3 }}
                  style={{ display: 'flex', justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start' }}
                >
                  <div style={{
                    maxWidth: '72%',
                    padding: '9px 14px',
                    borderRadius: msg.role === 'user' ? '14px 14px 4px 14px' : '14px 14px 14px 4px',
                    background: msg.role === 'user'
                      ? 'rgba(139,124,248,0.12)'
                      : msg.role === 'system'
                        ? 'rgba(248,113,113,0.08)'
                        : 'rgba(255,255,255,0.04)',
                    border: msg.role === 'user'
                      ? '1px solid rgba(139,124,248,0.2)'
                      : msg.role === 'system'
                        ? '1px solid rgba(248,113,113,0.15)'
                        : '1px solid rgba(255,255,255,0.05)',
                    fontSize: 13,
                    color: msg.role === 'system' ? '#f87171' : 'rgba(255,255,255,0.82)',
                    lineHeight: 1.55,
                  }}>
                    {msg.text}
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>

            {streaming && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ display: 'flex' }}>
                <div style={{ maxWidth: '72%', padding: '9px 14px', borderRadius: '14px 14px 14px 4px', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.05)', fontSize: 13, color: 'rgba(255,255,255,0.82)', lineHeight: 1.55 }}>
                  {streamBuffer || <span style={{ color: 'var(--text-muted)' }}>AI typing...</span>}
                </div>
              </motion.div>
            )}

            <div ref={bottomRef} />
          </div>

          {/* Input bar */}
          <div style={{ padding: '12px 16px', borderTop: '1px solid var(--border)', display: 'flex', gap: 8, alignItems: 'center' }}>
            <input
              ref={inputRef}
              className="input-field flex-1"
              placeholder={sessionId ? 'Type a message...' : 'Start a session first'}
              value={input}
              disabled={sendDisabled}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={onKey}
            />

            <button
              className={recording ? 'btn-danger' : 'btn-ghost'}
              onClick={toggleMic}
              disabled={micDisabled}
              title={recording ? 'Stop recording' : 'Record voice note'}
              style={{ flexShrink: 0 }}
            >
              {recording ? <MicOff size={15} /> : <Mic size={15} />}
            </button>

            <button className="btn-primary" onClick={send} disabled={sendDisabled || !input.trim()} style={{ flexShrink: 0 }}>
              <Send size={15} />
            </button>
          </div>

        </div>
      </div>
    </motion.div>
  );
}
