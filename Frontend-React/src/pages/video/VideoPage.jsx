import { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import {
  Video,
  VideoOff,
  Mic,
  MicOff,
  PhoneOff,
  MessageSquare,
  BarChart3,
  Clock,
  LogIn,
  LogOut,
  Send,
  X,
  User,
  Monitor,
  AlertCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import { extractArray, extractObject } from '../../utils/extract';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import Avatar from '../../components/common/Avatar';
import LoadingSkeleton from '../../components/feedback/LoadingSkeleton';
import ErrorState from '../../components/feedback/ErrorState';
import EmptyState from '../../components/feedback/EmptyState';
import useWebRTC from '../../hooks/useWebRTC';
import useSignaling from '../../hooks/useSignaling';
import { useAuth } from '../../contexts/AuthContext';
import * as webrtcApi from '../../api/webrtc';

function useTimer(isRunning) {
  const [elapsed, setElapsed] = useState(0);
  const intervalRef = useRef(null);

  useEffect(() => {
    if (isRunning) {
      setElapsed(0);
      intervalRef.current = setInterval(() => setElapsed((t) => t + 1), 1000);
    } else {
      clearInterval(intervalRef.current);
    }
    return () => clearInterval(intervalRef.current);
  }, [isRunning]);

  const minutes = String(Math.floor(elapsed / 60)).padStart(2, '0');
  const seconds = String(elapsed % 60).padStart(2, '0');
  return `${minutes}:${seconds}`;
}

function ConnectionIndicator({ connectionState }) {
  const map = {
    new: { color: 'bg-gray-400', label: 'Idle' },
    connecting: { color: 'bg-yellow-400 animate-pulse', label: 'Connecting' },
    connected: { color: 'bg-green-400', label: 'Connected' },
    disconnected: { color: 'bg-red-400 animate-pulse', label: 'Disconnected' },
    failed: { color: 'bg-red-500', label: 'Failed' },
    closed: { color: 'bg-gray-400', label: 'Ended' },
    completed: { color: 'bg-gray-400', label: 'Ended' },
    ice: { color: 'bg-yellow-400 animate-pulse', label: 'Connecting' },
    checking: { color: 'bg-yellow-400 animate-pulse', label: 'Checking' },
  };

  const state = map[connectionState] || map.new;

  return (
    <div className="flex items-center gap-1.5">
      <span className={`w-2 h-2 rounded-full ${state.color}`} />
      <span className="text-xs text-gray-400">{state.label}</span>
    </div>
  );
}

function StatusBadge({ status }) {
  const map = {
    active: 'success',
    completed: 'info',
    ended: 'danger',
    pending: 'warning',
    created: 'warning',
  };
  const labels = {
    active: 'Live',
    completed: 'Completed',
    ended: 'Ended',
    pending: 'Pending',
    created: 'Ready',
  };
  return (
    <Badge variant={map[status] || 'default'} size="sm">
      {labels[status] || status}
    </Badge>
  );
}

function SessionCard({ session, userId, onJoin }) {
  const isMentor = userId === session.mentor_id;
  const otherParty = isMentor ? session.mentee : session.mentor;
  const durationMin = session.duration_seconds != null
    ? `${Math.floor(session.duration_seconds / 60)}m ${session.duration_seconds % 60}s`
    : null;

  const isActive = ['active', 'created'].includes(session.status);
  const canJoin = isActive;

  return (
    <Card padding="md" className="hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Avatar name={otherParty?.name} size="md" />
          <div>
            <p className="font-semibold text-gray-900 dark:text-gray-100">
              {otherParty?.name || 'Unknown'}
            </p>
            <div className="flex items-center gap-3 mt-0.5">
              <span className="text-xs text-gray-500 flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {session.started_at
                  ? format(new Date(session.started_at), 'MMM d, yyyy HH:mm')
                  : 'Not started'}
              </span>
              {durationMin && (
                <span className="text-xs text-gray-500">{durationMin}</span>
              )}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <StatusBadge status={session.status} />
          {canJoin && (
            <Button
              size="sm"
              icon={LogIn}
              onClick={() => onJoin(session)}
            >
              Join
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
}

function ChatPanel({ messages, onSend, sending }) {
  const [msg, setMsg] = useState('');
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = () => {
    if (!msg.trim()) return;
    onSend(msg.trim());
    setMsg('');
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {messages.length === 0 ? (
          <p className="text-sm text-gray-400 text-center mt-8">No messages yet</p>
        ) : (
          messages.map((m, i) => (
            <div key={`${m.created_at || i}-${i}`} className="group">
              <div className="flex items-start gap-2">
                <Avatar name={m.sender || m.user_name} size="sm" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline gap-2">
                    <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                      {m.sender || m.user_name || 'Unknown'}
                    </span>
                    {m.created_at && (
                      <span className="text-[10px] text-gray-400">
                        {format(new Date(m.created_at), 'HH:mm')}
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-gray-600 dark:text-gray-300 break-words">
                    {m.message}
                  </p>
                </div>
              </div>
            </div>
          ))
        )}
        <div ref={endRef} />
      </div>
      <div className="border-t border-gray-200 dark:border-gray-700 p-3">
        <div className="flex gap-2">
          <input
            type="text"
            value={msg}
            onChange={(e) => setMsg(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder="Type a message..."
            className="flex-1 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            onClick={handleSend}
            disabled={!msg.trim() || sending}
            className="p-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}


function VideoCallInterface({
  session,
  participants,
  messages,
  stats,
  userId,
  onJoin,
  onLeave,
  onEnd,
  onComplete,
  onSendChat,
  joinMut,
  leaveMut,
  endMut,
  completeMut,
  chatMut,
}) {
  const [sidePanel, setSidePanel] = useState(null);
  const [callStarted, setCallStarted] = useState(false);
  const [localChatMessages, setLocalChatMessages] = useState([]);
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const retryTimeoutRef = useRef(null);
  const offerSentRef = useRef(false);

  const allMessages = useMemo(() => {
    const combined = [...(messages || []), ...localChatMessages];
    const seen = new Set();
    return combined.filter((m) => {
      const key = `${m.sender || m.user_name}-${m.message}-${m.created_at || m.timestamp}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [messages, localChatMessages]);

  const signalingSend = useCallback(async (type, data) => {
    try {
      console.log('[VideoCall] Sending direct signal:', type);
      await webrtcApi.signal({
        session_id: session.session_id,
        type,
        data,
      });
    } catch (err) {
      console.error('[VideoCall] Direct signal send failed:', err);
    }
  }, [session?.session_id]);

  const webrtcRef = useRef(null);

  const handleSignal = useCallback((type, data, fromUserId) => {
    if (String(fromUserId) === String(userId)) return;
    console.log('[VideoCall] Received signal:', type, 'from:', fromUserId, 'myId:', userId);
    webrtcRef.current?.handleSignal(type, data);
  }, [userId]);

  const handleChatMessage = useCallback((event) => {
    setLocalChatMessages((prev) => {
      const exists = prev.some(
        (m) => m.message === event.message && m.user_name === event.user_name
      );
      if (exists) return prev;
      return [...prev, {
        sender: event.user_name,
        message: event.message,
        created_at: event.timestamp,
      }];
    });
  }, []);

  const { sendSignal } = useSignaling({
    sessionId: callStarted ? session?.session_id : null,
    onSignal: handleSignal,
    onChatMessage: handleChatMessage,
  });

  const webrtcRtc = useWebRTC({
    sessionId: session?.session_id,
    userId,
    signalingSend: sendSignal,
  });

  useEffect(() => {
    webrtcRef.current = webrtcRtc;
  }, [webrtcRtc]);

  const isMentorUser = String(session?.mentor_id || '') === String(userId || '');
  const peerJoined = useMemo(() => {
    const currentUserId = String(userId || '');
    return participants.some((p) => String(p.user_id) !== currentUserId);
  }, [participants, userId]);

  const canShowJoinSession = isMentorUser || peerJoined;

  const prevPeerJoinedRef = useRef(peerJoined);
  useEffect(() => {
    if (peerJoined && !prevPeerJoinedRef.current && !isMentorUser) {
      toast.success('The mentor has joined the session. You can now join!');
    }
    prevPeerJoinedRef.current = peerJoined;
  }, [peerJoined, isMentorUser]);

  const timer = useTimer(callStarted && session?.status === 'active');

  const toggleSide = (panel) => setSidePanel((prev) => (prev === panel ? null : panel));

  useEffect(() => {
    if (localVideoRef.current && webrtcRtc.localStream) {
      localVideoRef.current.srcObject = webrtcRtc.localStream;
    }
  }, [webrtcRtc.localStream]);

  useEffect(() => {
    if (remoteVideoRef.current && webrtcRtc.remoteStream) {
      remoteVideoRef.current.srcObject = webrtcRtc.remoteStream;
    }
  }, [webrtcRtc.remoteStream]);

  useEffect(() => {
    if (callStarted && isMentorUser && peerJoined && !offerSentRef.current) {
      offerSentRef.current = true;
      webrtcRef.current?.createOffer().then(() => {
        console.log('[VideoCall] Offer sent successfully');
      }).catch((err) => {
        console.error('[VideoCall] Offer failed:', err);
      });
    }
  }, [callStarted, isMentorUser, peerJoined]);

  const handleJoin = async () => {
    try {
      offerSentRef.current = false;
      await webrtcRtc.startLocalStream();
      await webrtcRtc.createPeerConnection();
      webrtcRtc.activateCall();
      await joinMut.mutateAsync(session.session_id);
      setCallStarted(true);
      console.log('[VideoCall] Join initiated. isMentorUser:', isMentorUser, 'userId:', userId);
    } catch (err) {
      toast.error('Failed to start camera/microphone or join session');
    }
  };

  const handleEnd = () => {
    webrtcRtc.endCall();
    onEnd();
    setCallStarted(false);
  };

  const handleLeave = () => {
    webrtcRtc.endCall();
    onLeave();
    setCallStarted(false);
  };

  const handleScreenShare = async () => {
    const success = await webrtcRtc.shareScreen();
    if (!success) {
      toast.error('Screen sharing failed');
    }
  };

  const handleSendChat = (msg) => {
    onSendChat({ sessionId: session.session_id, message: msg });
    setLocalChatMessages((prev) => [
      ...prev,
      {
        sender: 'You',
        message: msg,
        created_at: new Date().toISOString(),
      },
    ]);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between bg-gray-800 dark:bg-gray-900 rounded-xl px-4 py-2.5">
        <div className="flex items-center gap-3">
          <span className={`w-2.5 h-2.5 rounded-full ${
            callStarted && session.status === 'active' ? 'bg-green-400 animate-pulse' : 'bg-gray-500'
          }`} />
          <span className="text-sm font-medium text-white">Mentoring Session</span>
          <ConnectionIndicator connectionState={webrtcRtc.connectionState} />
        </div>
        <div className="flex items-center gap-4">
          <span className="text-xs text-gray-400 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5" />
            {callStarted ? timer : '00:00'}
          </span>
          <StatusBadge status={session.status} />
        </div>
      </div>

      {webrtcRtc.mediaError && (
        <div className="flex flex-col gap-3 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-red-500 shrink-0" />
            <p className="text-sm font-medium text-red-700 dark:text-red-300">{webrtcRtc.mediaError}</p>
          </div>
          {webrtcRtc.mediaError.includes('denied') && (
            <div className="text-xs text-red-600 dark:text-red-400 space-y-1 ml-7">
              <p>To enable camera/microphone access:</p>
              <ul className="list-disc space-y-0.5 ml-4">
                <li>Click the lock/camera icon in your browser's address bar</li>
                <li>Select "Allow" for camera and microphone</li>
                <li>Reload the page and try again</li>
              </ul>
            </div>
          )}
          <button
            onClick={() => window.location.reload()}
            className="self-start text-xs font-medium text-red-700 dark:text-red-300 hover:text-red-800 dark:hover:text-red-200 underline"
          >
            Reload and try again
          </button>
        </div>
      )}

      <div className="flex gap-3" style={{ height: 'calc(100vh - 180px)' }}>
        <div className="flex-1 flex flex-col">
          <div className="relative bg-gray-900 rounded-2xl overflow-hidden flex-1" style={{ minHeight: 'calc(100vh - 220px)' }}>
            <video
              ref={remoteVideoRef}
              autoPlay
              playsInline
              muted={false}
              className="absolute inset-0 w-full h-full object-cover"
              style={{ display: webrtcRtc.remoteStream ? 'block' : 'none' }}
            />

            {!webrtcRtc.remoteStream && (
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                {callStarted && session.status === 'active' ? (
                  <>
                    <div className="w-28 h-28 rounded-full bg-gray-700 flex items-center justify-center mb-4">
                      <User className="w-14 h-14 text-gray-400" />
                    </div>
                    <p className="text-gray-400 text-sm">Waiting for peer to connect...</p>
                  </>
                ) : (
                  <>
                    <Video className="w-16 h-16 text-gray-600 mb-3" />
                    <p className="text-gray-500 text-sm">Click Join to start the session</p>
                  </>
                )}
              </div>
            )}

            {webrtcRtc.localStream && (
              <div className="absolute bottom-4 right-4 w-48 h-36 rounded-xl overflow-hidden border-2 border-white/20 shadow-lg">
                <video
                  ref={localVideoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover"
                />
              </div>
            )}
          </div>

          <div className="flex items-center justify-center gap-3 mt-3">
            {!callStarted && canShowJoinSession ? (
              <Button icon={LogIn} onClick={handleJoin} loading={joinMut.isPending}>
                {isMentorUser ? 'Start Session' : 'Join Session'}
              </Button>
            ) : callStarted ? (
              <>
                <button
                  onClick={webrtcRtc.toggleMic}
                  className={`p-3 rounded-full transition-all ${
                    webrtcRtc.isMicOn
                      ? 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-200'
                      : 'bg-red-500 text-white'
                  }`}
                  title={webrtcRtc.isMicOn ? 'Mute' : 'Unmute'}
                >
                  {webrtcRtc.isMicOn ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
                </button>
                <button
                  onClick={webrtcRtc.toggleCam}
                  className={`p-3 rounded-full transition-all ${
                    webrtcRtc.isCamOn
                      ? 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-200'
                      : 'bg-red-500 text-white'
                  }`}
                  title={webrtcRtc.isCamOn ? 'Camera Off' : 'Camera On'}
                >
                  {webrtcRtc.isCamOn ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}
                </button>
                <button
                  onClick={handleScreenShare}
                  className="p-3 rounded-full bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-300 dark:hover:bg-gray-600 transition-all"
                  title="Share Screen"
                >
                  <Monitor className="w-5 h-5" />
                </button>
                <button
                  onClick={handleLeave}
                  className="p-3 rounded-full bg-yellow-500 text-white hover:bg-yellow-600 transition-all"
                  title="Leave"
                >
                  <LogOut className="w-5 h-5" />
                </button>
                <button
                  onClick={handleEnd}
                  className="p-3 rounded-full bg-red-500 text-white hover:bg-red-600 transition-all"
                  title="End Session"
                >
                  <PhoneOff className="w-5 h-5" />
                </button>
              </>
            ) : (
              <div className="flex flex-col items-center gap-2">
                <div className="text-sm text-gray-400">
                  {peerJoined ? 'The mentor is waiting for you' : 'Waiting for mentor to join...'}
                </div>
                {peerJoined && (
                  <button
                    onClick={handleJoin}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-green-500 text-white font-medium hover:bg-green-600 transition-colors"
                  >
                    <LogIn className="w-4 h-4" />
                    Join Session
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {sidePanel && (
          <div className="w-80 bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 flex flex-col overflow-hidden" style={{ maxHeight: '520px' }}>
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-gray-500" />
                <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">Chat</h3>
              </div>
              <button
                onClick={() => setSidePanel(null)}
                className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              >
                <X className="w-4 h-4 text-gray-400" />
              </button>
            </div>
            <div className="flex-1 overflow-hidden">
              <ChatPanel
                messages={allMessages}
                onSend={handleSendChat}
                sending={chatMut.isPending}
              />
            </div>
          </div>
        )}
      </div>

      {callStarted && (
        <div className="flex items-center justify-end gap-2">
          <button
            onClick={() => toggleSide('chat')}
            className={`p-3 rounded-full transition-all ${
              sidePanel === 'chat'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-300 dark:hover:bg-gray-600'
            }`}
            title="Chat"
          >
            <MessageSquare className="w-5 h-5" />
          </button>
        </div>
      )}

      {Object.keys(stats).length > 0 && (
        <Card padding="md">
          <div className="flex items-center gap-2 mb-3">
            <BarChart3 className="w-4 h-4 text-gray-500" />
            <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">Call Statistics</h3>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {Object.entries(stats).map(([key, value]) => (
              <div key={key} className="bg-gray-50 dark:bg-gray-800/50 rounded-lg p-3">
                <p className="text-[10px] uppercase tracking-wider text-gray-500 mb-1">
                  {key.replace(/_/g, ' ')}
                </p>
                <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {typeof value === 'object' ? JSON.stringify(value) : String(value)}
                </p>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}

export default function VideoPage() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const userId = user?.id;

  const getBookingParam = () => {
    try {
      return new URLSearchParams(window.location.search).get('booking');
    } catch {
      return null;
    }
  };
  const [bookingParam] = useState(getBookingParam);

  const clearBookingParam = useCallback(() => {
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('booking');
      window.history.replaceState({}, '', url.pathname + url.hash);
    } catch { /* ignore */ }
  }, []);

  const [activeSession, setActiveSession] = useState(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const autoJoinDone = useRef(false);

  const { data: historyData, isLoading, error } = useQuery({
    queryKey: ['video-history'],
    queryFn: () => webrtcApi.getHistory({ per_page: 50 }),
  });

  const rawSessions = historyData?.data?.data ?? historyData?.data ?? {};
  const sessions = Array.isArray(rawSessions) ? rawSessions : Array.isArray(rawSessions.data) ? rawSessions.data : Array.isArray(rawSessions.items) ? rawSessions.items : [];

  const filteredSessions = useMemo(() => {
    if (statusFilter === 'all') return sessions;
    if (statusFilter === 'active') return sessions.filter(s => ['active', 'created'].includes(s.status));
    return sessions.filter(s => s.status === statusFilter);
  }, [sessions, statusFilter]);

  const { data: participantsData } = useQuery({
    queryKey: ['video-participants', activeSession?.session_id],
    queryFn: () => webrtcApi.getParticipants(activeSession.session_id),
    enabled: !!activeSession?.session_id,
    refetchInterval: activeSession?.session_id ? 500 : false,
    refetchOnWindowFocus: true,
  });

  const { data: chatHistoryData } = useQuery({
    queryKey: ['video-chat', activeSession?.session_id],
    queryFn: () => webrtcApi.getChatHistory(activeSession.session_id),
    enabled: !!activeSession?.session_id,
  });

  const { data: statsData } = useQuery({
    queryKey: ['video-stats', activeSession?.session_id],
    queryFn: () => webrtcApi.getStatistics(activeSession.session_id),
    enabled: !!activeSession?.session_id,
  });

  const participants = extractArray(participantsData);
  const messages = extractArray(chatHistoryData);
  const statistics = extractObject(statsData);

  const joinMutation = useMutation({
    mutationFn: (sessionId) => webrtcApi.joinSession(sessionId),
    onSuccess: (data) => {
      const result = extractObject(data);
      setActiveSession((prev) => ({
        ...prev,
        status: result?.status || 'active',
      }));
      toast.success('Joined session');
    },
    onError: (err) => toast.error(err?.response?.data?.message || 'Failed to join'),
  });

  const leaveMutation = useMutation({
    mutationFn: (sessionId) => webrtcApi.leaveSession(sessionId),
    onSuccess: () => {
      toast.success('Left session');
      setActiveSession(null);
      queryClient.invalidateQueries({ queryKey: ['video-history'] });
    },
    onError: (err) => toast.error(err?.response?.data?.message || 'Failed to leave'),
  });

  const endMutation = useMutation({
    mutationFn: (sessionId) => webrtcApi.endSession(sessionId),
    onSuccess: () => {
      toast.success('Session ended');
      setActiveSession(null);
      queryClient.invalidateQueries({ queryKey: ['video-history'] });
    },
    onError: (err) => toast.error(err?.response?.data?.message || 'Failed to end session'),
  });

  const completeMutation = useMutation({
    mutationFn: (sessionId) => webrtcApi.completeSession({ session_id: sessionId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['video-history'] });
      toast.success('Session completed');
      setActiveSession(null);
    },
    onError: (err) => toast.error(err?.response?.data?.message || 'Failed to complete session'),
  });

  const chatMutation = useMutation({
    mutationFn: ({ sessionId, message }) => webrtcApi.sendChat({ session_id: sessionId, message }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['video-chat', activeSession?.session_id] });
    },
    onError: (err) => toast.error(err?.response?.data?.message || 'Failed to send chat'),
  });

  const handleJoinSession = async (session) => {
    const sessionId = session.id;
    const bookingId = session.booking_id || session.id;

    if (!bookingId) {
      toast.error('Invalid session data');
      return;
    }

    try {
      let sessionData = session;

      if (!session.meeting_token) {
        let res;
        try {
          res = await webrtcApi.getSessionByBooking(bookingId);
          sessionData = extractObject(res);
          if (sessionData.status !== 'confirmed' && sessionData.status !== 'completed' && sessionData.status !== 'active') {
            toast.error('Booking is not confirmed yet');
            clearBookingParam();
            return;
          }
        } catch (getSessionErr) {
          if (getSessionErr?.response?.status === 404) {
            const createRes = await webrtcApi.createToken({ booking_id: bookingId });
            const created = extractObject(createRes);
            sessionData = {
              session_id: created.session_id,
              meeting_token: created.token,
              room_uuid: created.room_name,
              status: 'created',
            };
          } else {
            throw getSessionErr;
          }
        }
      }

      const resolvedSessionId = sessionData.session_id || sessionId || `session-${bookingId}`;

      console.log('[VideoPage] handleJoinSession resolved:', {
        sessionData_session_id: sessionData.session_id,
        historyItem_session_id: sessionId,
        resolvedSessionId,
        mentor_id: sessionData.mentor_id || session.mentor_id,
        mentee_id: sessionData.mentee_id || session.mentee_id,
      });

      setActiveSession({
        ...sessionData,
        session_id: resolvedSessionId,
        status: sessionData.status || session.status || 'created',
        room_uuid: sessionData.room_uuid || session.room_uuid,
        mentor_id: sessionData.mentor_id || session.mentor_id,
        mentee_id: sessionData.mentee_id || session.mentee_id,
      });

      clearBookingParam();
    } catch (err) {
      const msg = err?.response?.data?.message;
      if (err?.response?.status === 404) {
        toast.error('No video session found for this booking');
      } else if (err?.response?.status === 422) {
        toast.error(msg || 'Booking is not confirmed yet');
      } else {
        toast.error(msg || 'Failed to load video session');
      }
    }
  };

  useEffect(() => {
    if (!bookingParam || autoJoinDone.current || activeSession || isLoading) return;

    const targetSession = sessions.find(
      (s) => String(s.booking_id) === String(bookingParam) || String(s.id) === String(bookingParam)
    );

    if (targetSession) {
      autoJoinDone.current = true;
      handleJoinSession(targetSession);
    } else if (!isLoading) {
      autoJoinDone.current = true;
      handleJoinSession({ id: bookingParam, booking_id: bookingParam });
    }
  }, [bookingParam, sessions, isLoading, activeSession]);

  const statusTabs = [
    { id: 'all', label: 'All Sessions' },
    { id: 'active', label: 'Active' },
    { id: 'completed', label: 'Completed' },
  ];

  if (activeSession) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            onClick={() => {
              setActiveSession(null);
              queryClient.invalidateQueries({ queryKey: ['video-history'] });
            }}
          >
            ← Back to Sessions
          </Button>
        </div>

        <VideoCallInterface
          session={activeSession}
          participants={participants}
          messages={messages}
          stats={statistics}
          userId={userId}
          onJoin={() => joinMutation.mutate(activeSession.session_id)}
          onLeave={() => leaveMutation.mutate(activeSession.session_id)}
          onEnd={() => endMutation.mutate(activeSession.session_id)}
          onComplete={() => completeMutation.mutate(activeSession.session_id)}
          onSendChat={(payload) => chatMutation.mutate(payload)}
          joinMut={joinMutation}
          leaveMut={leaveMutation}
          endMut={endMutation}
          completeMut={completeMutation}
          chatMut={chatMutation}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Video Sessions"
        description="Join and manage your mentoring video sessions"
      />

      <div className="flex gap-2">
        {statusTabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setStatusFilter(tab.id)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              statusFilter === tab.id
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <LoadingSkeleton rows={5} />
      ) : error ? (
        <ErrorState message="Failed to load video sessions" />
      ) : filteredSessions.length === 0 ? (
        <EmptyState
          title="No video sessions"
          description="Sessions are created when a booking is confirmed. Book a session with a mentor to get started."
          icon={Video}
        />
      ) : (
        <div className="space-y-3">
          {filteredSessions.map((s) => (
            <SessionCard
              key={s.id}
              session={s}
              userId={userId}
              onJoin={handleJoinSession}
            />
          ))}
        </div>
      )}
    </div>
  );
}
