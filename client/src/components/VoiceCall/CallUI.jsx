import React, { useEffect, useRef, useState } from "react";
import CryptoJS from "crypto-js";
import { useAuth } from "../../contexts/AuthContext";
import { ContactAvatar } from "../MoodAvatar";
import { Phone, PhoneOff, Mic, MicOff, Video, VideoOff } from 'lucide-react';

export default function CallUI({
  otherUserId: propOtherUserId,
  otherUserName = "Remote User",
  otherUserPhoto = null, // Expects URL or null
  otherUserMood = "chill",
  incomingCallData = null,
  initialVideo = false,
  enableSignalEncryption = true,
  onClose = () => {},
}) {
  const { currentUser } = useAuth();
  const localUid = currentUser?.uid;

  // Refs
  const pcRef = useRef(null);
  const localStreamRef = useRef(null);
  const remoteAudioRef = useRef(null);
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const iceCandidatesQueue = useRef([]); 
  const otherUserIdRef = useRef(incomingCallData ? incomingCallData.from : propOtherUserId);

  // State
  const [status, setStatus] = useState(incomingCallData ? "ringing" : "calling");
  const statusRef = useRef(status);
  const onCloseRef = useRef(onClose);
  const endedRef = useRef(false);
  const closeTimeoutRef = useRef(null);

  useEffect(() => { statusRef.current = status; }, [status]);
  useEffect(() => { onCloseRef.current = onClose; }, [onClose]);

  const [isMuted, setIsMuted] = useState(false);
  const [isVideoEnabled, setIsVideoEnabled] = useState(false);
  const [hasRemoteVideo, setHasRemoteVideo] = useState(false);
  const [duration, setDuration] = useState(0);
  const [callAlert, setCallAlert] = useState(null);
  const [floatingReactions, setFloatingReactions] = useState([]);
  const [callReason, setCallReason] = useState("");
  
  // Track remote stream in ref so we can re-attach it when UI mounts
  const remoteStreamRefVal = useRef(null); 

  // Timer
  useEffect(() => {
    let timer;
    if (status === 'in-call') {
      timer = setInterval(() => setDuration(prev => prev + 1), 1000);
    }
    return () => clearInterval(timer);
  }, [status]);

  // --- ADDED: Close Button for Ended Call State ---
  const handleClose = () => {
      if (onCloseRef.current) onCloseRef.current();
  };

  // --- RINGTONE GENERATOR ---
  const playIncomingRing = () => {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      const ctx = new AudioContext();
      
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();
      
      // Standard US Ring frequency (approx)
      osc1.frequency.value = 440;
      osc2.frequency.value = 480;
      
      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);
      
      const now = ctx.currentTime;
      
      // Create a loop of ringing: 2s ON, 4s OFF
      // We schedule 5 cycles (30 seconds) which is plenty for a ring
      for (let i = 0; i < 10; i++) {
        const start = now + i * 6;
        const end = start + 2;
        
        gain.gain.setValueAtTime(0, start);
        gain.gain.linearRampToValueAtTime(0.1, start + 0.1); // Attack
        gain.gain.setValueAtTime(0.1, end); 
        gain.gain.linearRampToValueAtTime(0, end + 0.1);   // Release
      }
      
      osc1.start();
      osc2.start();
      
      return { stop: () => { try{ osc1.stop(); osc2.stop(); ctx.close(); }catch(e){} } };
    } catch(e) { return null; }
  };

  useEffect(() => {
     let ringtoneHandler = null;
     
     // Only ring if WE are the callee (incoming call)
     if (status === 'ringing') {
         // 1. Play Ringtone
         ringtoneHandler = playIncomingRing();
         
         // 2. Speak "Incoming Call"
         if ('speechSynthesis' in window) {
             // Cancel any previous speech
             window.speechSynthesis.cancel();
             const utterance = new SpeechSynthesisUtterance(`Incoming call from ${otherUserName}`);
             // utterance.rate = 0.9;
             window.speechSynthesis.speak(utterance);
         }
     }
     
     return () => {
         if (ringtoneHandler) ringtoneHandler.stop();
         if ('speechSynthesis' in window) window.speechSynthesis.cancel();
     };
  }, [status, otherUserName]);

  // Handle Glare (Simultaneous calls) & Renegotiation
  useEffect(() => {
    if (incomingCallData) {
       // 1. RENEGOTIATION (Already in call)
       if (status === 'in-call') {
           const handleRenegotiation = async () => {
              const pc = pcRef.current;
              if (pc && incomingCallData.envelope.type === 'offer') {
                 console.log("🔄 Handling renegotiation offer...");
                 try {
                   await pc.setRemoteDescription(new RTCSessionDescription(incomingCallData.payload));
                   const answer = await pc.createAnswer();
                   await pc.setLocalDescription(answer);
                   sendSignal("answer", { sdp: answer.sdp, type: answer.type });
                 } catch (err) {
                   console.error("Renegotiation failed", err);
                 }
              }
           };
           handleRenegotiation();
           return;
       }

       // 2. INITIAL CALL GLARE HANDLING
       if (status === 'calling') {
         const myUid = localUid;
         const otherUid = incomingCallData.from;

         // Simple tie-breaker: Lower UID yields and accepts the incoming call.
         // Higher UID ignores the incoming call and continues as the Caller.
         if (myUid < otherUid) {
            console.log("Glare detected: yielding to incoming call (I am callee)");
            // Close the outgoing attempt
            if (pcRef.current) {
              pcRef.current.close();
              pcRef.current = null;
            }
            iceCandidatesQueue.current = [];
            
            setStatus('ringing');
            otherUserIdRef.current = incomingCallData.from;
         } else {
            console.log("Glare detected: persisting as caller (I am caller)");
            // We ignore the incoming call data and wait for them to answer OUR offer.
         }
      }
    }
  }, [incomingCallData, status, localUid]);

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const rtcConfig = { iceServers: [{ urls: "stun:stun.l.google.com:19302" }] };

  // --- Encryption ---
  const getSharedSecret = (uid1, uid2) => CryptoJS.SHA256([uid1, uid2].sort().join("")).toString();
  
  const encodePayload = (payload) => {
    if (!enableSignalEncryption) return { payload, encrypted: false };
    const secret = getSharedSecret(localUid, otherUserIdRef.current);
    const plaintext = JSON.stringify(payload);
    const ciphertext = CryptoJS.AES.encrypt(plaintext, secret).toString();
    return { payload: ciphertext, encrypted: true };
  };

  const sendSignal = (type, payload) => {
    const socket = window.__SIGNAL_SOCKET__;
    if (!socket || !socket.connected) return;
    const { payload: finalPayload, encrypted } = encodePayload(payload);
    socket.emit("signal", {
      type, from: localUid, to: otherUserIdRef.current, payload: finalPayload, encrypted, ts: Date.now()
    });
  };

  // --- WebRTC Setup ---
  const createPeerConnection = () => {
    if (pcRef.current) return pcRef.current;
    const pc = new RTCPeerConnection(rtcConfig);

    pc.onicecandidate = (event) => {
      if (event.candidate) sendSignal("ice", { candidate: event.candidate });
    };

    pc.ontrack = (event) => {
      console.log("🔊/📹 Stream Received");
      const stream = event.streams[0];
      
      // Audio
      if (remoteAudioRef.current) {
        remoteAudioRef.current.srcObject = stream;
        remoteAudioRef.current.play().catch(e => console.error("Audio Autoplay blocked", e));
      }
      
      // Video
      const videoTracks = stream.getVideoTracks();
      if (videoTracks.length > 0) {
         setHasRemoteVideo(true);
         remoteStreamRefVal.current = stream; // Save for useEffect

         // Monitor track mute/unmute to update UI
         videoTracks[0].onmute = () => setHasRemoteVideo(false);
         videoTracks[0].onunmute = () => setHasRemoteVideo(true);
         videoTracks[0].onended = () => setHasRemoteVideo(false);

         if (remoteVideoRef.current) {
            remoteVideoRef.current.srcObject = stream;
            remoteVideoRef.current.play().catch(e => console.error("Video Autoplay blocked", e));
         }
      }
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === "connected") setStatus("in-call");
      if (["disconnected", "failed", "closed"].includes(pc.connectionState)) endCall("connection-lost");
    };

    pcRef.current = pc;
    return pc;
  };

  const getLocalMedia = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: Boolean(initialVideo),
      });
      if (initialVideo && stream.getVideoTracks().length > 0) {
        setIsVideoEnabled(true);
      }
      localStreamRef.current = stream;
      return stream;
    } catch (err) {
      if (initialVideo) {
        try {
          const audioOnly = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
          localStreamRef.current = audioOnly;
          return audioOnly;
        } catch {}
      }
      setCallAlert("Microphone access was denied. Please allow microphone permissions in your browser.");
      endCall("local-error");
    }
  };

  // Sync Local Video when enabled
  useEffect(() => {
    if (isVideoEnabled && localVideoRef.current && localStreamRef.current) {
        const videoTrack = localStreamRef.current.getVideoTracks()[0];
        if (videoTrack) {
            const newStream = new MediaStream([videoTrack]);
            localVideoRef.current.srcObject = newStream;
            localVideoRef.current.play().catch(e => console.log("Local video play error", e));
        }
    }
  }, [isVideoEnabled]);

  // Sync Remote Video when state changes (Fix for "grey screen" if ref wasn't ready)
  useEffect(() => {
    if (hasRemoteVideo && remoteVideoRef.current && remoteStreamRefVal.current) {
        remoteVideoRef.current.srcObject = remoteStreamRefVal.current;
        remoteVideoRef.current.play().catch(e => console.log("Remote video play error", e));
    }
  }, [hasRemoteVideo]);

  const toggleVideo = async () => {
    if (isVideoEnabled) {
       // Turn off
       const videoTrack = localStreamRef.current?.getVideoTracks()[0];
       if (videoTrack) {
         videoTrack.stop();
         localStreamRef.current.removeTrack(videoTrack);
         const sender = pcRef.current.getSenders().find(s => s.track && s.track.kind === 'video');
         if (sender) pcRef.current.removeTrack(sender);
       }
       setIsVideoEnabled(false);
       
       // Negotiate removal
       try {
         const offer = await pcRef.current.createOffer();
         await pcRef.current.setLocalDescription(offer);
         sendSignal("offer", { sdp: offer.sdp, type: offer.type });
       } catch (e) { console.error("Renegotiation error (video off)", e); }
       
    } else {
       // Turn on
       try {
         const videoStream = await navigator.mediaDevices.getUserMedia({ video: true });
         const videoTrack = videoStream.getVideoTracks()[0];
         
         if (!localStreamRef.current) localStreamRef.current = new MediaStream();
         localStreamRef.current.addTrack(videoTrack);
         
         if (pcRef.current) {
            pcRef.current.addTrack(videoTrack, localStreamRef.current);
            // Negotiate addition
            const offer = await pcRef.current.createOffer();
            await pcRef.current.setLocalDescription(offer);
            sendSignal("offer", { sdp: offer.sdp, type: offer.type });
         }
         
         setIsVideoEnabled(true);
         // Effect will handle attaching stream to video ref
         
       } catch(e) {
         console.error("Failed to enable video", e);
         setCallAlert("Could not access camera. Please check camera permissions.");
       }
    }
  };

  const processIceQueue = async () => {
    const pc = pcRef.current;
    if (!pc || !pc.remoteDescription) return;
    while (iceCandidatesQueue.current.length > 0) {
      const candidate = iceCandidatesQueue.current.shift();
      try { await pc.addIceCandidate(new RTCIceCandidate(candidate)); } catch (e) {}
    }
  };

  // --- Call Actions ---
  const startCall = async () => {
    if (!otherUserIdRef.current) return;
    setStatus("calling");
    try {
      const pc = createPeerConnection();
      const stream = await getLocalMedia();
      if (!stream) return;
      stream.getTracks().forEach(t => pc.addTrack(t, stream));
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      sendSignal("offer", { sdp: offer.sdp, type: offer.type });
    } catch (e) { setStatus("error"); }
  };

  const answerCall = async () => {
    if (!incomingCallData) return;
    setStatus("connecting");
    try {
      const pc = createPeerConnection();
      const stream = await getLocalMedia();
      if (!stream) return;
      stream.getTracks().forEach(t => pc.addTrack(t, stream));
      
      const remoteDesc = new RTCSessionDescription(incomingCallData.payload);
      await pc.setRemoteDescription(remoteDesc);
      await processIceQueue();

      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      sendSignal("answer", { sdp: answer.sdp, type: answer.type });
      setStatus("in-call");
    } catch (e) { setStatus("error"); }
  };

  const triggerReaction = (emoji, broadcast = true) => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const left = 18 + Math.floor(Math.random() * 64);
    setFloatingReactions((prev) => [...prev, { id, emoji, left }]);
    setTimeout(() => {
      setFloatingReactions((prev) => prev.filter((r) => r.id !== id));
    }, 1800);
    if (broadcast && otherUserIdRef.current) {
      sendSignal("reaction", { emoji });
    }
  };

  const cleanupMediaAndPeer = () => {
    if (pcRef.current) {
      pcRef.current.ontrack = null;
      pcRef.current.onicecandidate = null;
      pcRef.current.onconnectionstatechange = null;
      try { pcRef.current.close(); } catch {}
      pcRef.current = null;
    }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => { try { t.stop(); } catch {} });
      localStreamRef.current = null;
    }
    if (remoteStreamRefVal.current) {
      remoteStreamRefVal.current.getTracks().forEach((t) => { try { t.stop(); } catch {} });
      remoteStreamRefVal.current = null;
    }
    if (remoteAudioRef.current) remoteAudioRef.current.srcObject = null;
    if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
    if (localVideoRef.current) localVideoRef.current.srcObject = null;
    iceCandidatesQueue.current = [];
  };

  const endCall = (reason = "local-hangup") => {
    if (endedRef.current) return;
    endedRef.current = true;
    console.log("Ending call, reason:", reason);

    cleanupMediaAndPeer();

    if ((reason === "local-hangup" || reason === "declined") && otherUserIdRef.current) {
      sendSignal("hangup", { reason });
    }

    setStatus("ended");
    setIsVideoEnabled(false);
    setHasRemoteVideo(false);

    closeTimeoutRef.current = setTimeout(() => {
      if (onCloseRef.current) onCloseRef.current();
    }, 850);
  };

  useEffect(() => {
    return () => {
      if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current);
      cleanupMediaAndPeer();
    };
  }, []);

  // --- Signal Listener ---
  useEffect(() => {
    const handleGlobalSignal = async (e) => {
      const { envelope, payload } = e.detail;
      // Use refs for current values
      if (envelope.from !== otherUserIdRef.current) return;

      const pc = pcRef.current;
      if (envelope.type === "hangup") { 
         console.log("Received hangup signal");
         if(statusRef.current !== 'ended') endCall("remote-hangup"); 
         return; 
      }
      if (envelope.type === "reaction" && payload?.emoji) {
         triggerReaction(payload.emoji, false);
         return;
      }
      if (envelope.type === "call-reason" && payload?.reason) {
         setCallReason(payload.reason);
         return;
      }
      if (envelope.type === "answer" && pc) {
        try {
          await pc.setRemoteDescription(new RTCSessionDescription(payload));
          await processIceQueue();
        } catch(err) {}
        return;
      } 
      if (envelope.type === "ice") {
        if (pc && pc.remoteDescription) {
           try { await pc.addIceCandidate(new RTCIceCandidate(payload.candidate)); } catch (err) {}
        } else {
           iceCandidatesQueue.current.push(payload.candidate);
        }
      }
    };

    window.addEventListener("signal:message", handleGlobalSignal);
    // Only start call if we are the initiator and haven't been preempted by incoming data
    if (!incomingCallData && status === "calling") startCall();

    return () => window.removeEventListener("signal:message", handleGlobalSignal);
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <audio ref={remoteAudioRef} autoPlay playsInline />

      <div
        className={`w-full toon-card rounded-2xl overflow-hidden flex flex-col chat-scenic transition-all duration-300 ${
          isVideoEnabled || hasRemoteVideo ? 'max-w-4xl h-[82vh]' : 'max-w-md'
        }`}
      >
        <div className="chat-scenic-blend" />

        {callAlert && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
            <div className="w-full max-w-xs p-5 rounded-2xl toon-card space-y-4 text-center">
              <h4 className="font-black text-base">Device Permission</h4>
              <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                {callAlert}
              </p>
              <button
                type="button"
                onClick={() => setCallAlert(null)}
                className="w-full py-2 rounded-xl text-xs font-black toon-btn btn-prim"
              >
                OK
              </button>
            </div>
          </div>
        )}

        {/* TOP CALL HUD */}
        <div
          className="relative z-10 px-5 py-3 border-b-2 flex items-center justify-between backdrop-blur-md"
          style={{ borderColor: 'var(--border-line)', background: 'var(--panel-glass)' }}
        >
          <div className="flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 border border-[#17172b] animate-pulse" />
            <span className="text-sm font-black">{otherUserName}</span>
          </div>
          <span
            className="px-3 py-0.5 rounded-full border-2 text-xs font-black mono-tag tabular-nums"
            style={{
              background: 'var(--btn-primary-bg)',
              color: 'var(--btn-primary-text)',
              borderColor: 'var(--border-line)',
            }}
          >
            {status === 'ringing'
              ? 'Incoming Call'
              : status === 'calling'
              ? 'Calling...'
              : status === 'in-call'
              ? formatTime(duration)
              : status === 'connecting'
              ? 'Connecting...'
              : 'Call Ended'}
          </span>
        </div>

        {/* FLOATING LIVE CALL REACTIONS */}
        <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
          {floatingReactions.map((r) => (
            <span
              key={r.id}
              style={{ left: `${r.left}%`, bottom: '84px' }}
              className="absolute text-3xl animate-bounce drop-shadow-md transition-all duration-1000"
            >
              {r.emoji}
            </span>
          ))}
        </div>

        {/* VIDEO / AUDIO STAGE */}
        {(isVideoEnabled || hasRemoteVideo) ? (
          <div className="flex-1 relative bg-black/75 flex items-center justify-center overflow-hidden z-10">
            {hasRemoteVideo ? (
              <video ref={remoteVideoRef} className="w-full h-full object-contain" autoPlay playsInline />
            ) : (
              <div className="flex flex-col items-center justify-center space-y-3">
                <div className="scale-125">
                  <ContactAvatar
                    user={{ uid: otherUserIdRef.current, displayName: otherUserName, photoURL: otherUserPhoto, mood: otherUserMood, isOnline: true }}
                    size="lg"
                    showStatus={true}
                  />
                </div>
                <p className="text-white font-black text-base pt-1">{otherUserName}</p>
                <p className="text-xs text-slate-300 font-semibold">Camera off</p>
              </div>
            )}

            {isVideoEnabled && (
              <div
                className="absolute bottom-4 right-4 w-36 h-48 rounded-2xl overflow-hidden border-2 shadow-[4px_4px_0px_var(--ink)] z-10 bg-slate-900"
                style={{ borderColor: 'var(--border-line)' }}
              >
                <video
                  ref={localVideoRef}
                  className="w-full h-full object-cover transform scale-x-[-1]"
                  autoPlay
                  playsInline
                  muted
                />
              </div>
            )}
          </div>
        ) : (
          <div className="relative z-10 py-10 px-6 flex flex-col items-center justify-end min-h-[270px] space-y-4">
            {/* Compact Halo Avatar so Background Art Shines Behind */}
            <div className="relative flex items-center justify-center">
              {(status === 'ringing' || status === 'calling' || status === 'connecting') && (
                <>
                  <span
                    className="absolute w-24 h-24 rounded-2xl border-2 animate-ping opacity-45"
                    style={{ borderColor: 'var(--btn-primary-bg)' }}
                  />
                </>
              )}
              <div className="scale-125 relative z-10">
                <ContactAvatar
                  user={{ uid: otherUserIdRef.current, displayName: otherUserName, photoURL: otherUserPhoto, mood: otherUserMood, isOnline: status === 'in-call' }}
                  size="lg"
                  showStatus={true}
                />
              </div>
            </div>

            {/* Compact Floating Nameplate Pill */}
            <div
              className="px-5 py-2.5 rounded-2xl border-2 shadow-[3px_3px_0px_var(--ink)] backdrop-blur-md text-center space-y-1.5"
              style={{ background: 'var(--panel-glass)', borderColor: 'var(--border-line)' }}
            >
              <h3 className="text-base font-black leading-none">{otherUserName}</h3>
              {callReason && (
                <div
                  className="inline-block px-2.5 py-0.5 rounded-full border text-[11px] font-black"
                  style={{
                    background: 'var(--btn-primary-bg)',
                    color: 'var(--btn-primary-text)',
                    borderColor: 'var(--border-line)',
                  }}
                >
                  💬 {callReason}
                </div>
              )}
              <div className="flex items-center justify-center gap-2">
                <span className="text-xs font-bold" style={{ color: 'var(--text-muted)' }}>
                  {status === 'in-call'
                    ? 'Voice Connected'
                    : status === 'ringing'
                    ? 'Incoming Voice Call'
                    : status === 'ended'
                    ? 'Call Ended'
                    : 'Ringing Peer...'}
                </span>
                {status === 'in-call' && (
                  <span className="flex items-end gap-0.5 h-3">
                    <span className="w-1 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    <span className="w-1 h-3 rounded-full bg-emerald-400 animate-pulse" />
                    <span className="w-1 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  </span>
                )}
              </div>
              {status === 'calling' && (
                <div className="flex flex-wrap justify-center gap-1 pt-1">
                  {['Quick question', 'Study check', 'Hang out'].map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => {
                        setCallReason(tag);
                        sendSignal('call-reason', { reason: tag });
                      }}
                      className="px-2 py-0.5 rounded-full border text-[10px] font-black"
                      style={{
                        borderColor: 'var(--border-line)',
                        background: callReason === tag ? 'var(--btn-primary-bg)' : 'var(--panel-alt)',
                        color: callReason === tag ? 'var(--btn-primary-text)' : 'var(--text-main)',
                      }}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* CALL CONTROLS BAR */}
        <div
          className="relative z-10 px-5 py-3.5 border-t-2 flex flex-wrap justify-center items-center gap-2.5 backdrop-blur-md"
          style={{ borderColor: 'var(--border-line)', background: 'var(--panel-glass)' }}
        >
          {status === 'ringing' ? (
            <>
              <button
                onClick={answerCall}
                aria-label="Answer call"
                className="px-5 py-2.5 rounded-xl text-xs font-black toon-btn btn-prim flex items-center gap-2"
              >
                <Phone size={18} fill="currentColor" />
                <span>Answer</span>
              </button>
              <button
                onClick={() => endCall('declined')}
                aria-label="Decline call"
                className="px-5 py-2.5 rounded-xl text-xs font-black toon-btn btn-danger-toon flex items-center gap-2"
              >
                <PhoneOff size={18} />
                <span>Decline</span>
              </button>
            </>
          ) : status === 'ended' ? (
            <button
              onClick={handleClose}
              className="px-6 py-2.5 rounded-xl text-xs font-black toon-btn btn-sec"
            >
              Back to Chat
            </button>
          ) : (
            <>
              <button
                onClick={() => {
                  if (localStreamRef.current) {
                    const audioTrack = localStreamRef.current.getAudioTracks()[0];
                    if (audioTrack) {
                      audioTrack.enabled = isMuted;
                      setIsMuted(!isMuted);
                    }
                  }
                }}
                aria-label={isMuted ? 'Unmute microphone' : 'Mute microphone'}
                className={`px-3.5 py-2 rounded-xl text-xs font-black toon-btn flex items-center gap-1.5 ${
                  isMuted ? 'btn-prim' : 'btn-sec'
                }`}
              >
                {isMuted ? <MicOff size={16} /> : <Mic size={16} />}
                <span>{isMuted ? 'Unmuted' : 'Mute'}</span>
              </button>

              {status === 'in-call' && (
                <button
                  onClick={toggleVideo}
                  aria-label={isVideoEnabled ? 'Turn off camera' : 'Turn on camera'}
                  className={`px-3.5 py-2 rounded-xl text-xs font-black toon-btn flex items-center gap-1.5 ${
                    isVideoEnabled ? 'btn-prim' : 'btn-sec'
                  }`}
                >
                  {isVideoEnabled ? <Video size={16} /> : <VideoOff size={16} />}
                  <span>{isVideoEnabled ? 'Cam On' : 'Video'}</span>
                </button>
              )}

              {/* Silent Live Call Reactions */}
              <div className="flex items-center gap-1">
                {['🔥', '👏', '😂'].map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => triggerReaction(em, true)}
                    className="w-8 h-8 rounded-xl toon-btn btn-sec text-sm flex items-center justify-center"
                    title={`Send ${em} reaction`}
                  >
                    {em}
                  </button>
                ))}
              </div>

              <button
                onClick={() => endCall('local-hangup')}
                aria-label="End call"
                className="px-4 py-2 rounded-xl text-xs font-black toon-btn btn-danger-toon flex items-center gap-1.5"
              >
                <PhoneOff size={16} />
                <span>End</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}