import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Phone, PhoneOff } from 'lucide-react';
import GlassCard from '../components/GlassCard';
import PageHeader from '../components/PageHeader';
import { voiceApi } from '../api';
import api from '../api';

const WS_URL  = 'ws://localhost:5000';
const GREETING = "Hi there, this is Emma speaking. How can I help you today?";

// Thinking phrases — synthesised once at session start, one plays instantly
// when VAD fires. Hides all downstream latency (transcription + LLM + TTS).
// Kept short (under 1s audio) so they don't delay the real response.
const THINKING_PHRASES = [
  "Sure, one moment.",
  "Let me check that.",
  "Okay, just a sec.",
  "Right, one moment.",
  "Hmm, let me see.",
  "Got it, one second.",
  "Alright, just a moment.",
];

// ── VAD config ───────────────────────────────────────────────────────────────
const RMS_THRESHOLD = 0.018;  // time-domain RMS — above = speech
const SILENCE_MS    = 500;    // ms of quiet after speech → stop (reduced from 700)
const MIN_RECORD_MS = 400;    // don't stop before this (avoids mic-open pop)
const MAX_RECORD_MS = 25000;  // hard safety stop

// ── Phase display ────────────────────────────────────────────────────────────
const PHASE = {
  idle:      { label: '',                    color: 'rgba(255,255,255,0.22)' },
  listening: { label: 'Listening...',        color: '#34d399'                },
  thinking:  { label: 'Thinking...',         color: '#8b7cf8'                },
  speaking:  { label: 'Emma is speaking...', color: '#5dade2'                },
};

// Split on sentence boundaries: ". " / "! " / "? " before uppercase/quote.
function splitSentences(text) {
  return text.split(/(?<=[.!?])\s+(?=[A-Z"'])/g).map(s => s.trim()).filter(Boolean);
}

// Detect complete sentences in a streaming token buffer.
function extractCompleteSentences(buf) {
  const parts = buf.split(/(?<=[.!?])\s+(?=[A-Z"'])/g);
  if (parts.length <= 1) return { complete: [], remaining: buf };
  return { complete: parts.slice(0, -1), remaining: parts[parts.length - 1] };
}

export default function VoiceTest() {
  const [sessionId, setSessionId] = useState(null);
  const [wsStatus,  setWsStatus]  = useState('disconnected');
  const [phase,     _setPhase]    = useState('idle');
  const [callLog,   setCallLog]   = useState([]);
  const [creating,  setCreating]  = useState(false);

  // ── Core refs ────────────────────────────────────────────────────────────
  const wsRef            = useRef(null);
  const audioRef         = useRef(null);
  const mediaRecorderRef = useRef(null);
  const chunksRef        = useRef([]);
  const sessionIdRef     = useRef(null);
  const phaseRef         = useRef('idle');
  const activeRef        = useRef(false);

  // VAD
  const vadIntervalRef   = useRef(null);
  const silenceTimerRef  = useRef(null);
  const maxTimerRef      = useRef(null);
  const audioCtxRef      = useRef(null);

  // Streaming TTS queue
  const ttsQueueRef      = useRef([]); // Promise<url|null>[]
  const streamEndedRef   = useRef(false);
  const playerRunningRef = useRef(false);
  const tokenBufRef      = useRef('');

  // Thinking phrases — cached blob URLs, ready to play immediately
  // thinkingPhrasesRef: string[] of object URLs (or empty if not ready)
  // thinkingReadyRef: boolean — true once all phrases are pre-synthesised
  const thinkingPhrasesRef = useRef([]);
  const thinkingReadyRef   = useRef(false);
  // Whether a thinking phrase is currently playing (so we don't play the
  // response on top of it — the player waits for it to finish)
  const thinkingPlayingRef = useRef(false);
  const thinkingAudioRef   = useRef(null);

  useEffect(() => { sessionIdRef.current = sessionId; }, [sessionId]);

  const setPhase = (p) => { phaseRef.current = p; _setPhase(p); };

  // ── Mount / unmount ──────────────────────────────────────────────────────
  useEffect(() => {
    return () => { activeRef.current = false; _cleanup(); };
  }, []);

  const _cleanup = () => {
    // Stop thinking audio if playing
    if (thinkingAudioRef.current) {
      thinkingAudioRef.current.pause();
      thinkingAudioRef.current = null;
    }
    thinkingPlayingRef.current = false;

    if (audioRef.current) { audioRef.current.pause(); audioRef.current = null; }
    _stopVAD();
    if (mediaRecorderRef.current?.state === 'recording') {
      try { mediaRecorderRef.current.stop(); } catch (_) {}
    }
    mediaRecorderRef.current?.stream?.getTracks().forEach(t => t.stop());
    mediaRecorderRef.current = null;
    wsRef.current?.close();
    wsRef.current = null;
  };

  const _stopVAD = () => {
    clearInterval(vadIntervalRef.current);
    clearTimeout(silenceTimerRef.current);
    clearTimeout(maxTimerRef.current);
    vadIntervalRef.current  = null;
    silenceTimerRef.current = null;
    maxTimerRef.current     = null;
    audioCtxRef.current?.close().catch(() => {});
    audioCtxRef.current = null;
  };

  const _resetStream = () => {
    tokenBufRef.current    = '';
    streamEndedRef.current = false;
    ttsQueueRef.current    = [];
  };

  // ── Pre-synthesise thinking phrases ─────────────────────────────────────
  // Called once per session after WS connects. Fires 5 parallel TTS requests,
  // stores blob URLs so playback is instant when needed.
  const prewarmThinkingPhrases = async () => {
    try {
      const results = await Promise.allSettled(
        THINKING_PHRASES.map(phrase =>
          api.post('/tts', { text: phrase }, { responseType: 'arraybuffer' })
        )
      );
      if (!activeRef.current) return;

      thinkingPhrasesRef.current = results.map(r => {
        if (r.status === 'fulfilled') {
          const blob = new Blob([r.value.data], { type: 'audio/mpeg' });
          return URL.createObjectURL(blob);
        }
        return null;
      }).filter(Boolean);

      thinkingReadyRef.current = thinkingPhrasesRef.current.length > 0;
    } catch {
      // Non-fatal — system still works, just without thinking phrases
      thinkingReadyRef.current = false;
    }
  };

  // Play a random thinking phrase immediately.
  // Returns a Promise that resolves when the phrase finishes playing.
  // If phrases aren't ready, resolves immediately (graceful degradation).
  const playThinkingPhrase = () => {
    if (!thinkingReadyRef.current || thinkingPhrasesRef.current.length === 0) {
      return Promise.resolve();
    }

    const urls  = thinkingPhrasesRef.current;
    const url   = urls[Math.floor(Math.random() * urls.length)];
    thinkingPlayingRef.current = true;
    setPhase('speaking'); // user hears Emma speaking immediately

    return new Promise(resolve => {
      const audio = new Audio(url);
      thinkingAudioRef.current = audio;

      const done = () => {
        thinkingPlayingRef.current = false;
        thinkingAudioRef.current   = null;
        resolve();
      };

      audio.onended = done;
      audio.onerror = done;
      audio.play().catch(done);
    });
  };

  // ── TTS queue player ─────────────────────────────────────────────────────
  const runPlayer = async () => {
    if (playerRunningRef.current) return;
    playerRunningRef.current = true;

    // If a thinking phrase is still playing, wait for it to finish before
    // starting the real response. This avoids audio overlap.
    while (thinkingPlayingRef.current && activeRef.current) {
      await new Promise(r => setTimeout(r, 20));
    }

    setPhase('speaking');

    try {
      while (true) {
        if (ttsQueueRef.current.length === 0) {
          if (streamEndedRef.current) break;
          await new Promise(r => setTimeout(r, 30));
          continue;
        }

        if (!activeRef.current) break;

        const urlPromise = ttsQueueRef.current.shift();
        const url = await urlPromise;

        if (!activeRef.current) { if (url) URL.revokeObjectURL(url); break; }
        if (!url) continue;

        await new Promise(resolve => {
          const audio = new Audio(url);
          audioRef.current = audio;
          audio.onended = resolve;
          audio.onerror = resolve;
          audio.play().catch(resolve);
        });

        URL.revokeObjectURL(url);
        audioRef.current = null;

        if ((ttsQueueRef.current.length > 0 || !streamEndedRef.current) && activeRef.current) {
          await new Promise(r => setTimeout(r, 350 + Math.random() * 350));
        }
      }
    } finally {
      playerRunningRef.current = false;
      audioRef.current = null;
    }

    if (activeRef.current) setTimeout(() => startListening(), 320);
  };

  const enqueueSentence = (sentence) => {
    if (!sentence.trim()) return;
    const urlPromise = api
      .post('/tts', { text: sentence.trim() }, { responseType: 'arraybuffer' })
      .then(res => {
        if (!activeRef.current) return null;
        const blob = new Blob([res.data], { type: 'audio/mpeg' });
        return URL.createObjectURL(blob);
      })
      .catch(() => null);

    ttsQueueRef.current.push(urlPromise);
    runPlayer();
  };

  // Speak static text (greeting) — treats full text as immediate, non-streamed
  const speakText = (text) => {
    _resetStream();
    setPhase('speaking');
    splitSentences(text).forEach(s => enqueueSentence(s));
    streamEndedRef.current = true;
    setCallLog(prev => [...prev, { role: 'assistant', text }]);
  };

  // ── WebSocket ────────────────────────────────────────────────────────────
  const connectWs = (sid) => {
    if (wsRef.current) { wsRef.current.close(); wsRef.current = null; }
    const ws = new WebSocket(`${WS_URL}?sessionId=${sid}`);
    wsRef.current = ws;

    ws.onopen  = () => setWsStatus('connected');
    ws.onerror = () => setWsStatus('error');
    ws.onclose = () => { setWsStatus('disconnected'); wsRef.current = null; };

    ws.onmessage = (event) => {
      if (!activeRef.current) return;
      let data;
      try { data = JSON.parse(event.data); } catch { return; }

      if (data.sessionId && data.sessionId !== sessionIdRef.current) return;

      // Streaming token — fire TTS as soon as a sentence boundary is detected
      if (data.type === 'voice_token' && data.token) {
        tokenBufRef.current += data.token;
        const { complete, remaining } = extractCompleteSentences(tokenBufRef.current);
        if (complete.length > 0) {
          tokenBufRef.current = remaining;
          complete.forEach(s => enqueueSentence(s));
        }
      }

      // Full reply — flush any remaining partial sentence, signal stream end
      if (data.type === 'voice_reply') {
        const replyText = data.reply?.trim();
        if (!replyText) return;

        const tail = tokenBufRef.current.trim();
        if (tail) enqueueSentence(tail);
        tokenBufRef.current    = '';
        streamEndedRef.current = true;

        setCallLog(prev => [...prev, { role: 'assistant', text: replyText }]);
      }

      // Error — abort queue and go back to listening
      if (data.type === 'voice_error') {
        console.error('[voice] WS error:', data.error ?? data.message);
        // Stop thinking phrase if still playing
        if (thinkingAudioRef.current) {
          thinkingAudioRef.current.pause();
          thinkingAudioRef.current   = null;
          thinkingPlayingRef.current = false;
        }
        tokenBufRef.current    = '';
        streamEndedRef.current = true;
        ttsQueueRef.current    = [];
        if (activeRef.current && phaseRef.current !== 'speaking') {
          setTimeout(() => startListening(), 400);
        }
      }
    };
  };

  // ── Session lifecycle ────────────────────────────────────────────────────
  const createSession = async () => {
    setCreating(true);
    try {
      const res = await voiceApi.createSession();
      const sid = res.data.sessionId;
      activeRef.current = true;
      _resetStream();
      thinkingReadyRef.current = false;
      thinkingPhrasesRef.current = [];

      setSessionId(sid);
      setCallLog([]);
      setPhase('idle');
      connectWs(sid);

      // Greet and pre-warm thinking phrases in parallel
      setTimeout(() => {
        if (activeRef.current) {
          speakText(GREETING);
          prewarmThinkingPhrases(); // background — ready before user finishes greeting
        }
      }, 600);
    } catch (err) {
      console.error('[voice] Session create:', err);
    } finally {
      setCreating(false);
    }
  };

  const endSession = () => {
    activeRef.current      = false;
    streamEndedRef.current = true;
    _cleanup();

    // Revoke thinking phrase URLs
    thinkingPhrasesRef.current.forEach(url => { try { URL.revokeObjectURL(url); } catch (_) {} });
    thinkingPhrasesRef.current = [];
    thinkingReadyRef.current   = false;

    setSessionId(null);
    setPhase('idle');
    setCallLog([]);
    setWsStatus('disconnected');
  };

  // ── VAD microphone recording ─────────────────────────────────────────────
  const startListening = async () => {
    if (!activeRef.current || phaseRef.current === 'listening') return;
    setPhase('listening');
    _resetStream();

    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (err) {
      console.error('[voice] Mic denied:', err);
      setPhase('idle');
      return;
    }
    if (!activeRef.current) { stream.getTracks().forEach(t => t.stop()); return; }

    chunksRef.current = [];
    const recorder = new MediaRecorder(stream);
    mediaRecorderRef.current = recorder;

    recorder.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };

    recorder.onstop = async () => {
      _stopVAD();
      stream.getTracks().forEach(t => t.stop());
      if (!activeRef.current) return;

      if (chunksRef.current.length === 0) {
        // No speech captured — restart silently
        setTimeout(() => startListening(), 300);
        return;
      }

      const blob = new Blob(chunksRef.current, { type: 'audio/webm' });

      // ── THINKING PHRASE: play immediately, then transcribe in parallel ──
      // The phrase starts playing before any API call is made.
      // transcribeAndSend runs in parallel — by the time the phrase ends,
      // the LLM response has usually already started streaming.
      const thinkingPromise = playThinkingPhrase();
      transcribeAndSend(blob, thinkingPromise);
    };

    recorder.start(100);
    const recordStart = Date.now();
    let hasSpoken = false;

    const stopRecording = (skip = false) => {
      if (skip) chunksRef.current = [];
      if (mediaRecorderRef.current?.state === 'recording') {
        try { mediaRecorderRef.current.stop(); } catch (_) {}
      }
    };

    // ── RMS-based VAD ──────────────────────────────────────────────────────
    try {
      const audioCtx  = new AudioContext();
      audioCtxRef.current = audioCtx;
      const source    = audioCtx.createMediaStreamSource(stream);
      const analyser  = audioCtx.createAnalyser();
      analyser.fftSize = 2048;
      source.connect(analyser);
      const timeDomain = new Uint8Array(analyser.fftSize);

      vadIntervalRef.current = setInterval(() => {
        if (!activeRef.current) { stopRecording(); return; }

        analyser.getByteTimeDomainData(timeDomain);
        const rms = Math.sqrt(
          timeDomain.reduce((sum, v) => sum + Math.pow((v - 128) / 128, 2), 0) / timeDomain.length
        );

        if (Date.now() - recordStart < MIN_RECORD_MS) return;

        if (rms > RMS_THRESHOLD) {
          hasSpoken = true;
          clearTimeout(silenceTimerRef.current);
          silenceTimerRef.current = null;
        } else if (hasSpoken && !silenceTimerRef.current) {
          silenceTimerRef.current = setTimeout(() => stopRecording(), SILENCE_MS);
        }
      }, 80);
    } catch {
      console.warn('[voice] AudioContext unavailable; using 6s fallback');
      maxTimerRef.current = setTimeout(() => stopRecording(), 6000);
      return;
    }

    maxTimerRef.current = setTimeout(() => {
      if (!hasSpoken) stopRecording(true);
      else stopRecording();
    }, MAX_RECORD_MS);
  };

  // ── Transcription → WS ──────────────────────────────────────────────────
  // thinkingDone: Promise that resolves when the thinking phrase finishes.
  // We don't wait for it here — the player waits for it before playing the reply.
  const transcribeAndSend = async (blob, _thinkingDone) => {
    if (!activeRef.current) return;
    setPhase('thinking');

    try {
      const form = new FormData();
      form.append('audio', blob, 'audio.webm');
      const res  = await api.post('/transcribe', form);
      const text = res.data.text?.trim();

      if (!activeRef.current) return;
      if (!text) {
        // Empty transcription — stop thinking phrase and retry
        if (thinkingAudioRef.current) {
          thinkingAudioRef.current.pause();
          thinkingAudioRef.current   = null;
          thinkingPlayingRef.current = false;
        }
        setTimeout(() => startListening(), 300);
        return;
      }

      setCallLog(prev => [...prev, { role: 'user', text }]);
      wsRef.current?.send(JSON.stringify({
        type: 'voice',
        sessionId: sessionIdRef.current,
        text,
      }));
    } catch (err) {
      console.error('[voice] Transcribe error:', err);
      if (thinkingAudioRef.current) {
        thinkingAudioRef.current.pause();
        thinkingAudioRef.current   = null;
        thinkingPlayingRef.current = false;
      }
      if (activeRef.current) setTimeout(() => startListening(), 500);
    }
  };

  // ── Render ───────────────────────────────────────────────────────────────
  const inCall = !!sessionId;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <PageHeader
        title="Voice Test"
        subtitle="Hands-free AI receptionist voice conversation"
      />

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 260px', gap: 16, alignItems: 'start' }}>

        {/* ── Call panel ── */}
        <GlassCard style={{
          display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'center',
          minHeight: 460, padding: 52,
        }}>
          {!inCall ? (
            <div style={{ textAlign: 'center' }}>
              <div style={{
                width: 72, height: 72, borderRadius: '50%', margin: '0 auto 28px',
                background: 'rgba(52,211,153,0.08)', border: '1px solid rgba(52,211,153,0.2)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <Phone size={28} style={{ color: '#34d399' }} />
              </div>
              <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 6 }}>
                One-click voice conversation
              </p>
              <p style={{
                fontFamily: '"JetBrains Mono", monospace', fontSize: 10,
                color: 'rgba(255,255,255,0.18)', letterSpacing: '0.08em',
                textTransform: 'uppercase', marginBottom: 28,
              }}>
                Emma greets · auto-listens · fully hands-free
              </p>
              <button
                className="btn-primary"
                onClick={createSession}
                disabled={creating}
                style={{ fontSize: 14, padding: '10px 24px' }}
              >
                <Phone size={14} />
                {creating ? 'Connecting...' : 'Start Voice Conversation'}
              </button>
            </div>
          ) : (
            <>
              {/* Animated orb */}
              <div style={{ marginBottom: 40 }}>
                <motion.div
                  style={{
                    width: 100, height: 100, borderRadius: '50%',
                    background:
                      phase === 'listening' ? 'rgba(52,211,153,0.08)'  :
                      phase === 'speaking'  ? 'rgba(93,173,226,0.08)'  :
                      phase === 'thinking'  ? 'rgba(139,124,248,0.08)' :
                                              'rgba(255,255,255,0.03)',
                    border: `2px solid ${PHASE[phase]?.color ?? 'rgba(255,255,255,0.08)'}`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    transition: 'background 0.4s ease, border-color 0.4s ease',
                  }}
                  animate={
                    phase === 'listening' ? { scale: [1, 1.07, 1] } :
                    phase === 'speaking'  ? { scale: [1, 1.04, 1] } :
                                           { scale: 1 }
                  }
                  transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
                >
                  <motion.div
                    style={{
                      width: 18, height: 18, borderRadius: '50%',
                      background: PHASE[phase]?.color ?? 'rgba(255,255,255,0.25)',
                      opacity: 0.85,
                    }}
                    animate={{ scale: phase === 'listening' ? [1, 1.35, 1] : 1 }}
                    transition={{ duration: 0.85, repeat: Infinity, ease: 'easeInOut' }}
                  />
                </motion.div>
              </div>

              {/* Phase label */}
              <AnimatePresence mode="wait">
                <motion.p
                  key={phase}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.22 }}
                  style={{
                    fontSize: 14, fontWeight: 500,
                    color: PHASE[phase]?.color ?? 'rgba(255,255,255,0.35)',
                    marginBottom: 8, letterSpacing: '0.01em', minHeight: 22,
                  }}
                >
                  {PHASE[phase]?.label ?? ''}
                </motion.p>
              </AnimatePresence>

              <p style={{
                fontFamily: '"JetBrains Mono", monospace',
                fontSize: 9, color: 'rgba(255,255,255,0.16)',
                letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 36,
              }}>
                {wsStatus}
              </p>

              <button className="btn-ghost" onClick={endSession} style={{ fontSize: 12 }}>
                <PhoneOff size={13} /> End Call
              </button>
            </>
          )}
        </GlassCard>

        {/* ── Call log ── */}
        <GlassCard style={{ padding: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column', maxHeight: 480 }}>
          <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
            <p className="section-title" style={{ fontSize: 13 }}>Call Log</p>
          </div>
          <div style={{
            flex: 1, overflowY: 'auto', padding: 16,
            display: 'flex', flexDirection: 'column', gap: 14,
          }}>
            {callLog.length === 0 ? (
              <p style={{
                fontFamily: '"JetBrains Mono", monospace',
                fontSize: 10, color: 'rgba(255,255,255,0.18)',
                textAlign: 'center', marginTop: 36,
                textTransform: 'uppercase', letterSpacing: '0.1em',
              }}>
                No conversation yet
              </p>
            ) : (
              callLog.map((entry, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: entry.role === 'user' ? 6 : -6 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.25 }}
                >
                  <p style={{
                    fontFamily: '"JetBrains Mono", monospace',
                    fontSize: 9, letterSpacing: '0.1em', textTransform: 'uppercase',
                    color: entry.role === 'user' ? '#8b7cf8' : '#5dade2',
                    marginBottom: 4,
                  }}>
                    {entry.role === 'user' ? 'You' : 'Emma'}
                  </p>
                  <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.68)', lineHeight: 1.6 }}>
                    {entry.text}
                  </p>
                </motion.div>
              ))
            )}
          </div>
        </GlassCard>

      </div>
    </motion.div>
  );
}
