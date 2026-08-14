import { useEffect, useCallback, useRef } from 'react';
import * as webrtcApi from '../api/webrtc';

export default function useSignaling({ sessionId, onSignal, onChatMessage }) {
  const lastSignalIdRef = useRef(0);
  const processedSignalIds = useRef(new Set());
  const processedChatKeys = useRef(new Set());
  const stopRef = useRef(false);
  const onSignalRef = useRef(onSignal);
  const onChatMessageRef = useRef(onChatMessage);

  useEffect(() => {
    onSignalRef.current = onSignal;
  }, [onSignal]);

  useEffect(() => {
    onChatMessageRef.current = onChatMessage;
  }, [onChatMessage]);

  useEffect(() => {
    if (!sessionId) return;

    console.log('[Signaling] Starting polling for session:', sessionId);
    stopRef.current = false;
    lastSignalIdRef.current = 0;
    processedSignalIds.current = new Set();
    processedChatKeys.current = new Set();

    const pollSignals = async () => {
      try {
        const signalRes = await webrtcApi.pollSignals(sessionId, lastSignalIdRef.current);
        const payload = signalRes?.data?.data || signalRes?.data || {};
        const signals = payload.signals || [];
        const serverLastId = payload.last_id || 0;

        if (signals.length > 0) {
          console.log('[Signaling] Received', signals.length, 'signals. Types:', signals.map(s => s.type), 'last_id:', serverLastId);
        }

        if (serverLastId > lastSignalIdRef.current) {
          console.log('[Signaling] Advancing lastSignalId:', lastSignalIdRef.current, '->', serverLastId);
          lastSignalIdRef.current = serverLastId;
        }

        for (const sig of signals) {
          if (!processedSignalIds.current.has(sig.id)) {
            processedSignalIds.current.add(sig.id);
            console.log('[Signaling] Processing signal:', sig.type, 'from user:', sig.from_user_id);
            if (onSignalRef.current) {
              onSignalRef.current(sig.type, sig.data, sig.from_user_id);
            }
          }
        }

        if (processedSignalIds.current.size > 2000) {
          const arr = Array.from(processedSignalIds.current).slice(-500);
          processedSignalIds.current = new Set(arr);
        }
      } catch (err) {
        const isTimeout = err?.code === 'ECONNABORTED' || String(err?.message || '').toLowerCase().includes('timeout');
        if (!isTimeout) {
          console.error('[Signaling] Signal poll failed:', err?.message);
        }
      }
    };

    const pollChat = async () => {
      try {
        const chatRes = await webrtcApi.getChatHistory(sessionId);
        const chatData = chatRes?.data?.data;
        const chatMessages = Array.isArray(chatData) ? chatData : (chatData?.data || []);

        for (const msg of chatMessages) {
          const key = `${msg.sender || ''}-${msg.message || ''}-${msg.created_at || ''}`;
          if (!processedChatKeys.current.has(key)) {
            processedChatKeys.current.add(key);
            if (onChatMessageRef.current) {
              onChatMessageRef.current({
                user_name: msg.sender || 'Unknown',
                message: msg.message,
                timestamp: msg.created_at,
              });
            }
          }
        }

        if (processedChatKeys.current.size > 2000) {
          const arr = Array.from(processedChatKeys.current).slice(-500);
          processedChatKeys.current = new Set(arr);
        }
      } catch (err) {
        const isTimeout = err?.code === 'ECONNABORTED' || String(err?.message || '').toLowerCase().includes('timeout');
        if (!isTimeout) {
          console.error('[Signaling] Chat poll failed:', err?.message);
        }
      }
    };

    const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

    const runSignalLoop = async () => {
      while (!stopRef.current) {
        await pollSignals();
        await delay(300);
      }
    };

    const runChatLoop = async () => {
      while (!stopRef.current) {
        await delay(2000);
        await pollChat();
      }
    };

    runSignalLoop();
    runChatLoop();

    return () => {
      console.log('[Signaling] Stopping polling for session:', sessionId);
      stopRef.current = true;
    };
  }, [sessionId]);

  const sendSignal = useCallback(async (type, data) => {
    if (!sessionId) {
      console.error('[Signaling] Cannot send signal:', type, '- sessionId is null/undefined');
      return;
    }
    try {
      console.log('[Signaling] Sending signal:', type, 'to session:', sessionId);
      await webrtcApi.signal({ session_id: sessionId, type, data });
      console.log('[Signaling] Signal sent successfully:', type);
    } catch (err) {
      console.error('[Signaling] Signal send failed:', type, err?.response?.status, err?.message);
    }
  }, [sessionId]);

  return { sendSignal };
}
