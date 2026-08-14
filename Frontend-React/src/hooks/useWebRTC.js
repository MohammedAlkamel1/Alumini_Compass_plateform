import { useState, useRef, useCallback, useEffect } from 'react';

const ICE_SERVERS = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
  ],
};

function normalizeSdp(sdp) {
  if (typeof sdp === 'string') {
    return sdp.replace(/\r\n/g, '\n').replace(/\r/g, '\n').replace(/\n/g, '\r\n');
  }
  return sdp;
}

function normalizeSessionDescription(desc) {
  if (!desc) return desc;

  if (typeof desc === 'string') {
    const trimmed = desc.trim();
    if (trimmed.startsWith('{')) {
      try {
        return normalizeSessionDescription(JSON.parse(trimmed));
      } catch (err) {
        // Fall through to raw SDP handling.
      }
    }
    return { type: 'offer', sdp: normalizeSdp(trimmed) };
  }

  if (desc && typeof desc === 'object') {
    if (desc.sdp && typeof desc.sdp === 'object') {
      return normalizeSessionDescription(desc.sdp);
    }

    if (typeof desc.type === 'string' && typeof desc.sdp === 'string') {
      return { type: desc.type, sdp: normalizeSdp(desc.sdp) };
    }
  }
  return desc;
}

function stripProblematicSdpLines(sdp) {
  if (typeof sdp !== 'string') return sdp;

  const lines = normalizeSdp(sdp)
    .split('\r\n')
    .map((line) => line.trimEnd())
    .filter(Boolean)
    .filter((line) => !/^a=ssrc:/i.test(line));

  return `${lines.join('\r\n')}\r\n`;
}

async function setRemoteDescriptionWithFallback(pc, sessionDescription, label) {
  try {
    await pc.setRemoteDescription(sessionDescription);
    return true;
  } catch (err) {
    const message = String(err?.message || '');
    const shouldRetry = message.includes('Failed to parse SessionDescription')
      || message.includes('Invalid SDP line');

    if (!shouldRetry || !sessionDescription?.sdp) {
      throw err;
    }

    const cleaned = {
      type: sessionDescription.type,
      sdp: stripProblematicSdpLines(sessionDescription.sdp),
    };

    console.debug(`[WebRTC] Retrying ${label} after SDP cleanup`);
    await pc.setRemoteDescription(cleaned);
    return true;
  }
}

export default function useWebRTC({ sessionId, userId, signalingSend }) {
  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const [connectionState, setConnectionState] = useState('new');
  const [isMicOn, setIsMicOn] = useState(true);
  const [isCamOn, setIsCamOn] = useState(true);
  const [mediaError, setMediaError] = useState(null);

  const pcRef = useRef(null);
  const localStreamRef = useRef(null);
  const remoteDescSetRef = useRef(false);
  const pendingCandidatesRef = useRef([]);
  const callActiveRef = useRef(false);
  const signalingSendRef = useRef(signalingSend);
  const handlingOfferRef = useRef(false);
  const handlingAnswerRef = useRef(false);

  useEffect(() => {
    signalingSendRef.current = signalingSend;
  }, [signalingSend]);

  const flushPendingCandidates = useCallback(async () => {
    if (!pcRef.current || !remoteDescSetRef.current) return;
    for (const c of pendingCandidatesRef.current) {
      try {
        await pcRef.current.addIceCandidate(new RTCIceCandidate(c));
      } catch (err) {
        console.error('Error adding buffered ICE candidate:', err);
      }
    }
    pendingCandidatesRef.current = [];
  }, []);

  const startLocalStream = useCallback(async () => {
    try {
      setMediaError(null);
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((t) => t.stop());
        localStreamRef.current = null;
        setLocalStream(null);
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' },
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      setLocalStream(stream);
      localStreamRef.current = stream;
      return stream;
    } catch (err) {
      console.error('Failed to get media devices:', err);
      if (err.name === 'NotAllowedError') {
        setMediaError('Camera/microphone access denied. Please allow permissions.');
      } else if (err.name === 'NotFoundError') {
        setMediaError('No camera or microphone found on this device.');
      } else {
        setMediaError(`Media error: ${err.message}`);
      }
      throw err;
    }
  }, []);

  const createPeerConnection = useCallback(() => {
    if (pcRef.current) {
      pcRef.current.close();
    }

    remoteDescSetRef.current = false;
    pendingCandidatesRef.current = [];
    handlingOfferRef.current = false;
    handlingAnswerRef.current = false;

    const pc = new RTCPeerConnection(ICE_SERVERS);
    pcRef.current = pc;

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        console.log('[WebRTC] ICE candidate generated:', event.candidate.candidate?.substring(0, 60));
        signalingSendRef.current('ice-candidate', { candidate: event.candidate.toJSON() });
      } else {
        console.log('[WebRTC] ICE gathering complete');
      }
    };

    pc.ontrack = (event) => {
      if (event.streams && event.streams[0]) {
        setRemoteStream(event.streams[0]);
      }
    };

    pc.onconnectionstatechange = () => {
      console.log('[WebRTC] Connection state changed:', pc.connectionState);
      setConnectionState(pc.connectionState);
    };

    pc.oniceconnectionstatechange = () => {
      console.log('[WebRTC] ICE connection state changed:', pc.iceConnectionState);
      setConnectionState(pc.iceConnectionState);
    };

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => {
        pc.addTrack(track, localStreamRef.current);
      });
    }

    return pc;
  }, []);

  const createOffer = useCallback(async () => {
    try {
      let pc = pcRef.current;
      if (!pc) {
        console.warn('[WebRTC] No PC when creating offer - creating one');
        pc = createPeerConnection();
      }
      if (!localStreamRef.current) {
        console.warn('[WebRTC] No local stream when creating offer');
      }
      console.log('[WebRTC] Creating offer...');
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      console.log('[WebRTC] Offer created. SDP length:', pc.localDescription?.sdp?.length, 'signalingSend available:', !!signalingSendRef.current);
      await signalingSendRef.current('offer', {
        sdp: {
          type: pc.localDescription.type,
          sdp: pc.localDescription.sdp,
        },
      });
      console.log('[WebRTC] Offer sent via signaling');
    } catch (err) {
      console.error('[WebRTC] Error creating offer:', err);
    }
  }, [createPeerConnection]);

  const handleOffer = useCallback(async (sdp) => {
    if (handlingOfferRef.current) {
      console.log('[WebRTC] Ignoring duplicate offer while one is already being processed');
      return;
    }

    handlingOfferRef.current = true;
    try {
      let pc = pcRef.current;
      if (!pc) {
        console.warn('[WebRTC] No PC when handling offer - creating one');
        pc = createPeerConnection();
      }

      if (remoteDescSetRef.current && pc.signalingState === 'stable' && pc.localDescription?.type === 'answer') {
        console.log('[WebRTC] Ignoring late duplicate offer after answer was already sent');
        return;
      }

      if (!localStreamRef.current) {
        console.warn('[WebRTC] No local stream when handling offer - offer may not include media tracks');
      }

      const normalizedSdp = normalizeSessionDescription(sdp);
      if (!normalizedSdp || typeof normalizedSdp.type !== 'string' || typeof normalizedSdp.sdp !== 'string') {
        throw new Error('Invalid offer SDP payload');
      }
      console.log('[WebRTC] Setting remote description (offer). SDP length:', normalizedSdp?.sdp?.length);
      await setRemoteDescriptionWithFallback(pc, normalizedSdp, 'offer');
      remoteDescSetRef.current = true;
      await flushPendingCandidates();

      if (pc.signalingState !== 'have-remote-offer') {
        console.log('[WebRTC] Offer ignored because signaling state is:', pc.signalingState);
        return;
      }

      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      console.log('[WebRTC] Sending answer. SDP length:', pc.localDescription?.sdp?.length);
      signalingSendRef.current('answer', {
        sdp: {
          type: pc.localDescription.type,
          sdp: pc.localDescription.sdp,
        },
      });
    } catch (err) {
      console.error('[WebRTC] Error handling offer:', err);
    } finally {
      handlingOfferRef.current = false;
    }
  }, [createPeerConnection, flushPendingCandidates]);

  const handleAnswer = useCallback(async (sdp) => {
    if (handlingAnswerRef.current) {
      console.log('[WebRTC] Ignoring duplicate answer while one is already being processed');
      return;
    }

    handlingAnswerRef.current = true;
    try {
      if (pcRef.current) {
        if (pcRef.current.signalingState !== 'have-local-offer') {
          console.log('[WebRTC] Ignoring answer because signaling state is:', pcRef.current.signalingState);
          return;
        }

        const normalizedSdp = normalizeSessionDescription(sdp);
        if (!normalizedSdp || typeof normalizedSdp.type !== 'string' || typeof normalizedSdp.sdp !== 'string') {
          throw new Error('Invalid answer SDP payload');
        }
        console.log('[WebRTC] Setting remote description (answer). SDP length:', normalizedSdp?.sdp?.length);
        await setRemoteDescriptionWithFallback(pcRef.current, normalizedSdp, 'answer');
        remoteDescSetRef.current = true;
        await flushPendingCandidates();
      }
    } catch (err) {
      console.error('Error setting remote description (answer):', err);
    } finally {
      handlingAnswerRef.current = false;
    }
  }, [flushPendingCandidates]);

  const handleIceCandidate = useCallback(async (candidate) => {
    if (pcRef.current && remoteDescSetRef.current) {
      try {
        console.log('[WebRTC] Adding ICE candidate:', candidate?.candidate?.substring(0, 50));
        await pcRef.current.addIceCandidate(new RTCIceCandidate(candidate));
        console.log('[WebRTC] ICE candidate added successfully');
      } catch (err) {
        console.error('[WebRTC] Error adding ICE candidate:', err);
      }
    } else {
      console.log('[WebRTC] Buffering ICE candidate (pc:', !!pcRef.current, 'remoteDescSet:', remoteDescSetRef.current, ')');
      pendingCandidatesRef.current.push(candidate);
    }
  }, []);

  const handleSignal = useCallback((type, data) => {
    console.log('[WebRTC] handleSignal called:', type, 'pcReady:', !!pcRef.current, 'streamReady:', !!localStreamRef.current);
    if (!pcRef.current) {
      console.warn('[WebRTC] No peer connection - creating one for signal:', type);
      createPeerConnection();
    }
    switch (type) {
      case 'offer':
        handleOffer(data?.sdp ?? data);
        break;
      case 'answer':
        handleAnswer(data?.sdp ?? data);
        break;
      case 'ice-candidate':
      case 'ice_candidate':
        handleIceCandidate(data?.candidate ?? data);
        break;
      default:
        console.warn('[WebRTC] Unknown signal type:', type);
    }
  }, [handleOffer, handleAnswer, handleIceCandidate, createPeerConnection]);

  const toggleMic = useCallback(() => {
    if (localStreamRef.current) {
      const audioTrack = localStreamRef.current.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        setIsMicOn(audioTrack.enabled);
      }
    }
  }, []);

  const toggleCam = useCallback(() => {
    if (localStreamRef.current) {
      const videoTrack = localStreamRef.current.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        setIsCamOn(videoTrack.enabled);
      }
    }
  }, []);

  const shareScreen = useCallback(async () => {
    try {
      const screenStream = await navigator.mediaDevices.getDisplayMedia({
        video: { cursor: 'always' },
        audio: false,
      });
      const screenTrack = screenStream.getVideoTracks()[0];

      if (pcRef.current) {
        const sender = pcRef.current.getSenders().find(
          (s) => s.track?.kind === 'video'
        );
        if (sender) {
          sender.replaceTrack(screenTrack);
        }
      }

      screenTrack.onended = () => {
        const camTrack = localStreamRef.current?.getVideoTracks()[0];
        if (camTrack && pcRef.current) {
          const sender = pcRef.current.getSenders().find(
            (s) => s.track?.kind === 'video'
          );
          if (sender) {
            sender.replaceTrack(camTrack);
          }
        }
      };

      return true;
    } catch (err) {
      console.error('Screen sharing failed:', err);
      return false;
    }
  }, []);

  const endCall = useCallback(() => {
    if (pcRef.current) {
      pcRef.current.close();
      pcRef.current = null;
    }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    }
    remoteDescSetRef.current = false;
    pendingCandidatesRef.current = [];
    handlingOfferRef.current = false;
    handlingAnswerRef.current = false;
    if (callActiveRef.current) {
      setLocalStream(null);
      setRemoteStream(null);
      setConnectionState('new');
      setIsMicOn(true);
      setIsCamOn(true);
      setMediaError(null);
      callActiveRef.current = false;
    }
  }, []);

  useEffect(() => {
    return () => {
      if (pcRef.current || localStreamRef.current) {
        endCall();
      }
    };
  }, [endCall]);

  const activateCall = useCallback(() => {
    callActiveRef.current = true;
  }, []);

  return {
    localStream,
    remoteStream,
    connectionState,
    isMicOn,
    isCamOn,
    mediaError,
    startLocalStream,
    createPeerConnection,
    createOffer,
    handleSignal,
    toggleMic,
    toggleCam,
    shareScreen,
    endCall,
    activateCall,
  };
}
