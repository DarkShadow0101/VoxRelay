import CryptoJS from 'crypto-js';
import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import CallUI from '../components/VoiceCall/CallUI';
import SignalingListener from '../components/SignalingListener';
import { MoodAvatar, ContactAvatar, MOODS } from '../components/MoodAvatar';
import {
  SCENE_PALETTES,
  BLEND_MODES,
  applySceneCssVariables,
  extractPaletteFromImage,
} from '../utils/sceneThemes';

import {
  LogOut,
  User,
  MessageSquare,
  Paperclip,
  Send,
  File,
  Download,
  X,
  Check,
  CheckCheck,
  Mic,
  Square,
  Camera,
  Search,
  ArrowLeft,
  Clock,
  PhoneCall,
  Video,
  Save,
  Database,
  Share,
  Trash2,
  CornerUpLeft,
  Star,
  Sparkles,
  FileText,
  Settings,
} from 'lucide-react';

import { storage, db } from '../firebase';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import {
  collection,
  addDoc,
  onSnapshot,
  query,
  orderBy,
  doc,
  writeBatch,
  updateDoc,
  getDoc,
  setDoc,
  Timestamp,
} from 'firebase/firestore';
import { updateProfile } from 'firebase/auth';

const disappearingMessageDurations = {
  off: { label: 'Off', duration: 0 },
  '24h': { label: '24 Hours', duration: 24 * 60 * 60 * 1000 },
  '7d': { label: '7 Days', duration: 7 * 24 * 60 * 60 * 1000 },
};

// --- ENCRYPTION HELPERS ---
const getSecretKey = (chatRoomId) => CryptoJS.SHA256(chatRoomId).toString();
const encryptMessage = (text, chatRoomId) => CryptoJS.AES.encrypt(text, getSecretKey(chatRoomId)).toString();
const decryptMessage = (encryptedText, chatRoomId) => {
  try {
    if (!encryptedText) return '';
    const bytes = CryptoJS.AES.decrypt(encryptedText, getSecretKey(chatRoomId));
    const originalText = bytes.toString(CryptoJS.enc.Utf8);
    return originalText || '[Encrypted Message]';
  } catch {
    return '[Encrypted Message]';
  }
};

const formatFileSize = (bytes) => {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const Dashboard = () => {
  const { currentUser, logout } = useAuth();
  const navigate = useNavigate();

  // UI & Theme States
  const [notification, setNotification] = useState(null);
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('vox_dark') === 'true');
  const [sceneKey, setSceneKey] = useState(() => localStorage.getItem('vox_scene') || 'shrine');
  const [blendIndex, setBlendIndex] = useState(0);
  const [customPalette, setCustomPalette] = useState(null);

  // Mood, Focus & Interactive Drawers
  const [myMood, setMyMood] = useState(() => localStorage.getItem('vox_mood') || 'chill');
  const [focusMode, setFocusMode] = useState(false);
  const [showMoodPicker, setShowMoodPicker] = useState(false);
  const [showOptionsBar, setShowOptionsBar] = useState(false);
  const [showSummary, setShowSummary] = useState(false);
  const [openTranscripts, setOpenTranscripts] = useState({});
  const [deliveryPriority, setDeliveryPriority] = useState('normal'); // 'normal' | 'gentle' | 'urgent'
  const [isWhisper, setIsWhisper] = useState(false);
  const [whisperTimers, setWhisperTimers] = useState({}); // { [msgId]: secondsLeft }
  const [showEmojiBar, setShowEmojiBar] = useState(false);
  const [sideTab, setSideTab] = useState('chats'); // 'chats' | 'online' | 'saved'
  const [savedUids, setSavedUids] = useState([]);
  const typingTimeoutRef = useRef(null);

  // Modals
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isDisappearingModalOpen, setIsDisappearingModalOpen] = useState(false);
  const [viewingMessage, setViewingMessage] = useState(null);
  const [messageToDelete, setMessageToDelete] = useState(null);

  // Data States
  const [users, setUsers] = useState([]);
  const [selectedChatUser, setSelectedChatUser] = useState(null);
  const [messages, setMessages] = useState([]);

  // Chat States
  const [loadingChat, setLoadingChat] = useState(false);
  const [newMessage, setNewMessage] = useState('');
  const [isRecipientTyping, setIsRecipientTyping] = useState(false);
  const [replyingTo, setReplyingTo] = useState(null);

  // File/Media States
  const [fileToSend, setFileToSend] = useState(null);
  const [filePreview, setFilePreview] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [mediaRecorder, setMediaRecorder] = useState(null);
  const [allowDownload, setAllowDownload] = useState(true);
  const [allowForward, setAllowForward] = useState(true);

  // Profile & Config States
  const [userPreferences, setUserPreferences] = useState({});
  const [currentChatConfig, setCurrentChatConfig] = useState(null);
  const [wallpaper, setWallpaper] = useState('');
  const [wallpaperFile, setWallpaperFile] = useState(null);
  const [wallpaperPreview, setWallpaperPreview] = useState('');
  const [newDisplayName, setNewDisplayName] = useState('');
  const [profilePicFile, setProfilePicFile] = useState(null);
  const [profilePicPreview, setProfilePicPreview] = useState('');
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);
  const [selectedBackupFrequency, setSelectedBackupFrequency] = useState('off');

  // Search & Forwarding
  const [searchQuery, setSearchQuery] = useState('');
  const [messageToForward, setMessageToForward] = useState(null);
  const [isForwarding, setIsForwarding] = useState(false);

  // Call UI States
  const [showCallUI, setShowCallUI] = useState(false);
  const [callInitialVideo, setCallInitialVideo] = useState(false);
  const [incomingCallData, setIncomingCallData] = useState(null);

  // Refs
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const profilePicInputRef = useRef(null);
  const wallpaperInputRef = useRef(null);
  const textareaRef = useRef(null);
  const audioChunksRef = useRef([]);
  const speechRecRef = useRef(null);
  const transcriptRef = useRef('');

  // Effective scene (respects synced chat backdrop if active)
  const effectiveSceneKey = currentChatConfig?.sharedBackdrop || sceneKey;
  const activeScene = SCENE_PALETTES[effectiveSceneKey] || SCENE_PALETTES.shrine;
  const activeBlend = BLEND_MODES[blendIndex] || BLEND_MODES[0];

  // Auto-dismiss notifications
  useEffect(() => {
    if (!notification) return;
    const t = setTimeout(() => setNotification(null), 3200);
    return () => clearTimeout(t);
  }, [notification]);

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login');
    } catch (error) {
      console.error('Logout failed', error);
    }
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isRecipientTyping]);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 120)}px`;
    }
  }, [newMessage]);

  // Extract palette dynamically if user uploaded a custom wallpaper
  useEffect(() => {
    let active = true;
    if (!wallpaper) {
      setCustomPalette(null);
      return;
    }
    extractPaletteFromImage(wallpaper, darkMode).then((palette) => {
      if (active) setCustomPalette(palette);
    });
    return () => {
      active = false;
    };
  }, [wallpaper, darkMode]);

  // Apply scene variables across the entire app
  useEffect(() => {
    applySceneCssVariables({
      sceneKey: effectiveSceneKey,
      darkMode,
      customWallpaperUrl: wallpaper || '',
      customColors: wallpaper ? customPalette : null,
      blendModeKey: activeBlend.key,
    });
    localStorage.setItem('vox_scene', sceneKey);
    localStorage.setItem('vox_dark', String(darkMode));
  }, [effectiveSceneKey, sceneKey, darkMode, wallpaper, customPalette, activeBlend.key]);

  // Incoming Call Handler
  const handleIncomingCall = useCallback(
    async (callerUid, payload, envelope) => {
      let found = (users || []).find((u) => u.uid === callerUid);
      if (!found) {
        try {
          const userDoc = await getDoc(doc(db, 'users', callerUid));
          found = userDoc.exists() ? { uid: callerUid, ...userDoc.data() } : { uid: callerUid, displayName: 'Unknown' };
        } catch {
          found = { uid: callerUid, displayName: 'Caller' };
        }
      }
      setSelectedChatUser(found);
      setCallInitialVideo(false);
      setIncomingCallData({ from: callerUid, payload, envelope });
      setShowCallUI(true);
    },
    [users]
  );

  const uploadFileToFirebase = async (file, path) => {
    const storageRef = ref(storage, path);
    const uploadTask = uploadBytes(storageRef, file);
    const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error('Upload timed out.')), 60000));
    const snapshot = await Promise.race([uploadTask, timeout]);
    return getDownloadURL(snapshot.ref);
  };

  // --- PERSIST PREFERENCES HELPERS ---
  const persistUserFields = async (fields) => {
    if (!currentUser?.uid) return;
    try {
      await setDoc(doc(db, 'users', currentUser.uid), fields, { merge: true });
    } catch (err) {
      console.error('Failed to persist user update', err);
    }
  };

  const handleMoodChange = async (moodKey) => {
    setMyMood(moodKey);
    localStorage.setItem('vox_mood', moodKey);
    setShowMoodPicker(false);
    await persistUserFields({ mood: moodKey });
    setNotification({ type: 'success', message: `Mood updated to ${MOODS[moodKey]?.label}` });
  };

  const handleToggleFocusMode = async () => {
    const next = !focusMode;
    setFocusMode(next);
    await persistUserFields({ focusMode: next });
    setNotification({
      type: 'info',
      message: next ? 'Focus Mode ON — quiet notifications' : 'Status set to Available',
    });
  };

  const handleSelectScene = async (nextScene) => {
    setSceneKey(nextScene);
    setWallpaper('');
    setWallpaperFile(null);
    setWallpaperPreview('');
    await persistUserFields({
      preferences: { ...userPreferences, scene: nextScene, wallpaper: '' },
    });
    if (selectedChatUser && currentChatConfig?.sharedBackdrop) {
      const chatRoomId = [currentUser.uid, selectedChatUser.uid].sort().join('_');
      await setDoc(doc(db, 'chats', chatRoomId), { sharedBackdrop: nextScene }, { merge: true });
    }
  };

  const handleToggleSyncBackdrop = async () => {
    if (!selectedChatUser) {
      setNotification({ type: 'info', message: 'Select a chat first to sync its backdrop.' });
      return;
    }
    const chatRoomId = [currentUser.uid, selectedChatUser.uid].sort().join('_');
    const isSynced = Boolean(currentChatConfig?.sharedBackdrop);
    try {
      await setDoc(
        doc(db, 'chats', chatRoomId),
        { sharedBackdrop: isSynced ? null : sceneKey },
        { merge: true }
      );
      setNotification({
        type: 'success',
        message: isSynced ? 'Shared Backdrop Sync turned off' : `Synced ${activeScene.name} with ${selectedChatUser.displayName}`,
      });
    } catch {
      setNotification({ type: 'error', message: 'Could not update shared backdrop.' });
    }
  };

  const handleToggleSaveContact = async (uid, e) => {
    e.stopPropagation();
    const exists = savedUids.includes(uid);
    const next = exists ? savedUids.filter((id) => id !== uid) : [...savedUids, uid];
    setSavedUids(next);
    await persistUserFields({ savedContacts: next });
  };

  // --- SEND MESSAGE ---
  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedChatUser) return;
    const chatRoomId = [currentUser.uid, selectedChatUser.uid].sort().join('_');
    const messagesRef = collection(db, 'chats', chatRoomId, 'messages');
    try {
      const encryptedText = encryptMessage(newMessage, chatRoomId);
      const messageData = {
        type: 'text',
        text: encryptedText,
        priority: deliveryPriority,
        whisper: isWhisper,
        revealed: false,
        senderId: currentUser.uid,
        timestamp: new Date().toISOString(),
        read: false,
        delivered: false,
      };
      if (currentChatConfig?.disappearingMessages?.duration > 0) {
        messageData.disappearAt = Timestamp.fromDate(
          new Date(Date.now() + currentChatConfig.disappearingMessages.duration)
        );
      }
      if (replyingTo) {
        messageData.replyTo = {
          messageId: replyingTo.id,
          senderName: replyingTo.senderId === currentUser.uid ? 'You' : selectedChatUser.displayName,
          fileType: replyingTo.fileType || null,
          text: replyingTo.text || null,
        };
      }
      await addDoc(messagesRef, messageData);
      setNewMessage('');
      setReplyingTo(null);
      setDeliveryPriority('normal');
      setIsWhisper(false);
      setShowEmojiBar(false);
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      setDoc(doc(db, 'chats', chatRoomId), { typingStatus: { [currentUser.uid]: false } }, { merge: true }).catch(() => {});
      setUsers((prev) => {
        const arr = prev || [];
        const idx = arr.findIndex((u) => u.uid === selectedChatUser.uid);
        if (idx === -1) return arr;
        const u = arr[idx];
        return [u, ...arr.slice(0, idx), ...arr.slice(idx + 1)];
      });
    } catch {
      setNotification({ type: 'error', message: 'Message failed to send.' });
    }
  };

  // --- LIVE TYPING INDICATOR ---
  const handleTypingChange = (val) => {
    setNewMessage(val);
    if (!selectedChatUser || !currentUser) return;
    const chatRoomId = [currentUser.uid, selectedChatUser.uid].sort().join('_');
    setDoc(doc(db, 'chats', chatRoomId), { typingStatus: { [currentUser.uid]: Boolean(val.trim()) } }, { merge: true }).catch(() => {});
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    if (val.trim()) {
      typingTimeoutRef.current = setTimeout(() => {
        setDoc(doc(db, 'chats', chatRoomId), { typingStatus: { [currentUser.uid]: false } }, { merge: true }).catch(() => {});
      }, 2000);
    }
  };

  // --- MESSAGE REACTIONS ---
  const handleToggleReaction = async (msg, emoji) => {
    if (!selectedChatUser || !currentUser) return;
    const chatRoomId = [currentUser.uid, selectedChatUser.uid].sort().join('_');
    const currentReactions = msg.reactions || {};
    const existingList = Array.isArray(currentReactions[emoji]) ? currentReactions[emoji] : [];
    const hasReacted = existingList.includes(currentUser.uid);
    const nextList = hasReacted
      ? existingList.filter((id) => id !== currentUser.uid)
      : [...existingList, currentUser.uid];
    const nextReactions = { ...currentReactions };
    if (nextList.length > 0) nextReactions[emoji] = nextList;
    else delete nextReactions[emoji];
    try {
      await updateDoc(doc(db, 'chats', chatRoomId, 'messages', msg.id), { reactions: nextReactions });
    } catch {
      setNotification({ type: 'error', message: 'Failed to update reaction.' });
    }
  };

  // --- WHISPER REVEAL & 15s AUTO-BURN ---
  const handleRevealWhisper = async (msg) => {
    if (!selectedChatUser || !currentUser || whisperTimers[msg.id] !== undefined) return;
    const chatRoomId = [currentUser.uid, selectedChatUser.uid].sort().join('_');
    let secs = 15;
    setWhisperTimers((prev) => ({ ...prev, [msg.id]: secs }));
    updateDoc(doc(db, 'chats', chatRoomId, 'messages', msg.id), { revealed: true }).catch(() => {});
    const iv = setInterval(async () => {
      secs -= 1;
      if (secs <= 0) {
        clearInterval(iv);
        setWhisperTimers((prev) => {
          const copy = { ...prev };
          delete copy[msg.id];
          return copy;
        });
        const burnedText = encryptMessage('💨 Whisper vanished.', chatRoomId);
        await updateDoc(doc(db, 'chats', chatRoomId, 'messages', msg.id), {
          text: burnedText,
          whisper: false,
          deleted: true,
        }).catch(() => {});
      } else {
        setWhisperTimers((prev) => ({ ...prev, [msg.id]: secs }));
      }
    }, 1000);
  };

  // --- CONFIRM & UPLOAD FILE ---
  const handleConfirmSendFile = async () => {
    const file = fileToSend;
    if (!file || !selectedChatUser) return;
    setFileToSend(null);
    setNotification({ type: 'info', message: `Uploading ${file.name}...` });
    try {
      const chatRoomId = [currentUser.uid, selectedChatUser.uid].sort().join('_');
      const fileName = `${Date.now()}_${file.name}`;
      const path = `uploads/chat/${chatRoomId}/${fileName}`;
      const downloadURL = await uploadFileToFirebase(file, path);
      const messagesRef = collection(db, 'chats', chatRoomId, 'messages');
      const encryptedFileName = encryptMessage(file.name, chatRoomId);
      const messageData = {
        type: 'file',
        fileName: encryptedFileName,
        fileSize: file.size,
        fileType: file.type,
        fileUrl: downloadURL,
        senderId: currentUser.uid,
        timestamp: new Date().toISOString(),
        read: false,
        delivered: false,
        allowDownload,
        allowForward,
      };
      if (currentChatConfig?.disappearingMessages?.duration > 0) {
        messageData.disappearAt = Timestamp.fromDate(
          new Date(Date.now() + currentChatConfig.disappearingMessages.duration)
        );
      }
      await addDoc(messagesRef, messageData);
      setNotification({ type: 'success', message: 'File sent!' });
    } catch (error) {
      setNotification({ type: 'error', message: `Upload Failed: ${error.message}` });
    }
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.type.startsWith('image/')) setFilePreview(URL.createObjectURL(file));
    else setFilePreview('');
    setFileToSend(file);
    setAllowDownload(true);
    setAllowForward(true);
    e.target.value = null;
  };

  // --- VOICE RECORDING + LIVE WEB SPEECH TRANSCRIPT ---
  const handleStartRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      setMediaRecorder(recorder);
      audioChunksRef.current = [];
      transcriptRef.current = '';

      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SpeechRecognition) {
        try {
          const rec = new SpeechRecognition();
          rec.continuous = true;
          rec.interimResults = false;
          rec.lang = 'en-US';
          rec.onresult = (event) => {
            let chunk = '';
            for (let i = event.resultIndex; i < event.results.length; i++) {
              chunk += event.results[i][0].transcript + ' ';
            }
            transcriptRef.current = (transcriptRef.current + ' ' + chunk).trim();
          };
          rec.start();
          speechRecRef.current = rec;
        } catch {
          speechRecRef.current = null;
        }
      }

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };
      recorder.onstop = async () => {
        if (speechRecRef.current) {
          try { speechRecRef.current.stop(); } catch {}
          speechRecRef.current = null;
        }
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        stream.getTracks().forEach((t) => t.stop());
        await handleSendAudioMessage(audioBlob, transcriptRef.current);
      };
      recorder.start();
      setIsRecording(true);
    } catch {
      setNotification({ type: 'error', message: 'Microphone access denied.' });
    }
  };

  const handleStopRecording = () => {
    if (mediaRecorder?.state === 'recording') mediaRecorder.stop();
    setIsRecording(false);
  };

  const handleSendAudioMessage = async (audioBlob, rawTranscript = '') => {
    setNotification({ type: 'info', message: 'Uploading voice message...' });
    try {
      const chatRoomId = [currentUser.uid, selectedChatUser.uid].sort().join('_');
      const fileName = `${Date.now()}_voice.webm`;
      const path = `uploads/chat/${chatRoomId}/${fileName}`;
      const downloadURL = await uploadFileToFirebase(audioBlob, path);
      const messagesRef = collection(db, 'chats', chatRoomId, 'messages');
      const cleanTranscript = rawTranscript.trim() || 'Voice note (no speech transcript captured)';
      const messageData = {
        type: 'audio',
        fileUrl: downloadURL,
        transcript: encryptMessage(cleanTranscript, chatRoomId),
        senderId: currentUser.uid,
        timestamp: new Date().toISOString(),
        read: false,
        delivered: false,
      };
      if (currentChatConfig?.disappearingMessages?.duration > 0) {
        messageData.disappearAt = Timestamp.fromDate(
          new Date(Date.now() + currentChatConfig.disappearingMessages.duration)
        );
      }
      await addDoc(messagesRef, messageData);
      setNotification({ type: 'success', message: 'Voice message sent!' });
    } catch (e) {
      setNotification({ type: 'error', message: `Voice Upload Failed: ${e.message}` });
    }
  };

  // --- PROFILE UPDATE ---
  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    setIsUpdatingProfile(true);
    setNotification({ type: 'info', message: 'Saving changes...' });
    try {
      let photoURL = currentUser.photoURL;
      let newWallpaperURL = wallpaper;
      if (profilePicFile) {
        photoURL = await uploadFileToFirebase(profilePicFile, `profile-pictures/${currentUser.uid}`);
      }
      if (wallpaperFile) {
        newWallpaperURL = await uploadFileToFirebase(wallpaperFile, `wallpapers/${currentUser.uid}`);
      }

      if (newDisplayName || photoURL !== currentUser.photoURL) {
        await updateProfile(currentUser, {
          displayName: newDisplayName || currentUser.displayName,
          photoURL,
        });
      }
      await setDoc(
        doc(db, 'users', currentUser.uid),
        {
          displayName: newDisplayName || currentUser.displayName,
          photoURL,
          preferences: {
            wallpaper: newWallpaperURL,
            backupFrequency: selectedBackupFrequency,
            scene: sceneKey,
          },
        },
        { merge: true }
      );
      setWallpaper(newWallpaperURL);
      setUserPreferences({
        wallpaper: newWallpaperURL,
        backupFrequency: selectedBackupFrequency,
        scene: sceneKey,
      });
      setNotification({ type: 'success', message: 'Settings Saved!' });
      setIsProfileModalOpen(false);
    } catch (e) {
      setNotification({ type: 'error', message: `Save failed: ${e.message}` });
    } finally {
      setIsUpdatingProfile(false);
    }
  };

  // --- MESSAGE ACTIONS ---
  const handleForwardMessage = async (targetUser) => {
    if (!messageToForward || !targetUser) return;
    const targetChatRoomId = [currentUser.uid, targetUser.uid].sort().join('_');
    const messagesRef = collection(db, 'chats', targetChatRoomId, 'messages');
    try {
      const forwardedMessage = {
        ...messageToForward,
        senderId: currentUser.uid,
        timestamp: new Date().toISOString(),
        read: false,
        delivered: false,
        edited: false,
        deleted: false,
        forwarded: true,
      };
      delete forwardedMessage.id;
      const originalChatRoomId = [currentUser.uid, selectedChatUser.uid].sort().join('_');
      if (forwardedMessage.type === 'text') {
        forwardedMessage.text = encryptMessage(
          decryptMessage(forwardedMessage.text, originalChatRoomId),
          targetChatRoomId
        );
      }
      if (forwardedMessage.type === 'file' && forwardedMessage.fileName) {
        forwardedMessage.fileName = encryptMessage(
          decryptMessage(forwardedMessage.fileName, originalChatRoomId),
          targetChatRoomId
        );
      }
      if (forwardedMessage.type === 'audio' && forwardedMessage.transcript) {
        forwardedMessage.transcript = encryptMessage(
          decryptMessage(forwardedMessage.transcript, originalChatRoomId),
          targetChatRoomId
        );
      }
      await addDoc(messagesRef, forwardedMessage);
      setNotification({ type: 'success', message: `Forwarded to ${targetUser.displayName}!` });
      setIsForwarding(false);
      setMessageToForward(null);
    } catch {
      setNotification({ type: 'error', message: 'Failed to forward message.' });
    }
  };

  const handleConfirmDeleteMessage = async () => {
    if (!messageToDelete || !selectedChatUser) return;
    const messageId = messageToDelete.id;
    setMessageToDelete(null);
    try {
      const chatRoomId = [currentUser.uid, selectedChatUser.uid].sort().join('_');
      const deletedText = encryptMessage('This message was deleted.', chatRoomId);
      await updateDoc(doc(db, 'chats', chatRoomId, 'messages', messageId), {
        text: deletedText,
        type: 'text',
        deleted: true,
      });
      setNotification({ type: 'success', message: 'Message deleted.' });
    } catch {
      setNotification({ type: 'error', message: 'Failed to delete.' });
    }
  };

  const handleExportChat = () => {
    if (!messages.length) {
      setNotification({ type: 'error', message: 'No messages to export.' });
      return;
    }
    const chatRoomId = selectedChatUser ? [currentUser.uid, selectedChatUser.uid].sort().join('_') : '';
    const exported = messages.map((m) => ({
      ...m,
      text: m.type === 'text' && chatRoomId ? decryptMessage(m.text, chatRoomId) : m.text,
    }));
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(exported, null, 2));
    const anchor = document.createElement('a');
    anchor.href = dataStr;
    anchor.download = `voxrelay-${selectedChatUser?.displayName || 'chat'}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setNotification({ type: 'success', message: 'Chat exported!' });
  };

  // --- REALTIME USER & PREFERENCES LOADING ---
  useEffect(() => {
    if (!currentUser) return;

    const unsubSelf = onSnapshot(doc(db, 'users', currentUser.uid), (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        if (data.mood) setMyMood(data.mood);
        if (typeof data.focusMode === 'boolean') setFocusMode(data.focusMode);
        if (Array.isArray(data.savedContacts)) setSavedUids(data.savedContacts);
        if (data.preferences) {
          setUserPreferences(data.preferences);
          if (data.preferences.wallpaper !== undefined) setWallpaper(data.preferences.wallpaper || '');
          if (data.preferences.scene && SCENE_PALETTES[data.preferences.scene]) {
            setSceneKey(data.preferences.scene);
          }
          if (data.preferences.backupFrequency) setSelectedBackupFrequency(data.preferences.backupFrequency);
        }
      }
    });

    const unsubUsers = onSnapshot(collection(db, 'users'), (snap) => {
      const list = snap.docs
        .map((d) => ({ ...d.data(), uid: d.data().uid || d.id, id: d.id }))
        .filter((u) => u.uid !== currentUser.uid);
      setUsers(list);
      setSelectedChatUser((prev) => {
        if (!prev) return prev;
        return list.find((u) => u.uid === prev.uid) || prev;
      });
    });

    return () => {
      unsubSelf();
      unsubUsers();
    };
  }, [currentUser]);

  // --- CHAT MESSAGES LISTENER ---
  useEffect(() => {
    if (!selectedChatUser || !currentUser) return;
    setLoadingChat(true);
    setShowSummary(false);
    const chatRoomId = [currentUser.uid, selectedChatUser.uid].sort().join('_');
    const q = query(collection(db, 'chats', chatRoomId, 'messages'), orderBy('timestamp'));

    const unsub = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
      const now = new Date();
      const filteredMsgs = msgs.filter((msg) => {
        if (msg.disappearAt) {
          const exp = msg.disappearAt.toDate ? msg.disappearAt.toDate() : new Date(msg.disappearAt);
          return exp > now;
        }
        return true;
      });
      setMessages(filteredMsgs);
      setLoadingChat(false);

      const batch = writeBatch(db);
      let updates = false;
      snapshot.docs.forEach((d) => {
        const m = d.data();
        if (m.senderId === selectedChatUser.uid && !m.read) {
          batch.update(d.ref, { read: true, readAt: new Date().toISOString() });
          updates = true;
        }
      });
      if (updates) batch.commit();
    });
    return () => unsub();
  }, [selectedChatUser, currentUser]);

  useEffect(() => {
    if (!selectedChatUser || !currentUser) return;
    const chatRoomId = [currentUser.uid, selectedChatUser.uid].sort().join('_');
    const unsub = onSnapshot(doc(db, 'chats', chatRoomId), (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        setCurrentChatConfig(data);
        setIsRecipientTyping(data.typingStatus?.[selectedChatUser.uid] || false);
      } else {
        setCurrentChatConfig(null);
      }
    });
    return () => unsub();
  }, [selectedChatUser, currentUser]);

  const filteredUsers = useMemo(() => {
    return (users || []).filter((user) => {
      if (sideTab === 'online' && user.isOnline !== true) return false;
      if (sideTab === 'saved' && !savedUids.includes(user.uid)) return false;
      return (user.displayName || '').toLowerCase().includes(searchQuery.toLowerCase());
    });
  }, [users, sideTab, savedUids, searchQuery]);

  // Real dynamic Catch-Up Summary from actual messages
  const threadSummary = useMemo(() => {
    if (!selectedChatUser) return [];
    const chatRoomId = [currentUser.uid, selectedChatUser.uid].sort().join('_');
    const total = messages.length;
    const voiceCount = messages.filter((m) => m.type === 'audio').length;
    const fileCount = messages.filter((m) => m.type === 'file').length;
    const urgentCount = messages.filter((m) => m.priority === 'urgent').length;
    const last = messages[messages.length - 1];
    let lastPreview = 'No messages yet.';
    if (last) {
      if (last.type === 'text') lastPreview = `"${decryptMessage(last.text, chatRoomId)}"`;
      else if (last.type === 'audio') lastPreview = 'Voice note sent';
      else lastPreview = 'Attachment shared';
    }
    return [
      `${total} total messages (${voiceCount} voice notes, ${fileCount} files${urgentCount ? `, ${urgentCount} urgent` : ''}).`,
      `Latest activity: ${lastPreview}`,
      `${selectedChatUser.displayName || 'Contact'} mood: ${MOODS[selectedChatUser.mood]?.label || 'Mood: Chill'}.`,
    ];
  }, [messages, selectedChatUser, currentUser]);

  if (!currentUser) {
    return (
      <div
        className="h-screen flex items-center justify-center font-bold"
        style={{ background: 'var(--shell-bg)', color: 'var(--text-main)' }}
      >
        Loading VoxRelay...
      </div>
    );
  }

  return (
    <div
      className="h-screen flex flex-col overflow-hidden"
      style={{ backgroundColor: 'var(--shell-bg)', color: 'var(--text-main)' }}
    >
      {/* TOP BAR */}
      <header
        className="px-4 sm:px-6 py-2.5 border-b-2 flex flex-wrap items-center justify-between gap-3 z-30 shrink-0"
        style={{ borderColor: 'var(--border-line)', background: 'var(--panel-bg)' }}
      >
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setShowMoodPicker((s) => !s)}
            title="Click to change your cartoon mood logo"
            className="w-11 h-11 rounded-2xl toon-btn btn-acc flex items-center justify-center relative"
          >
            <div className="bob">
              <MoodAvatar mood={myMood} />
            </div>
            <span
              className="absolute -bottom-1 -right-1 px-1.5 rounded-full border text-[9px] font-black"
              style={{
                background: 'var(--btn-primary-bg)',
                color: 'var(--btn-primary-text)',
                borderColor: 'var(--border-line)',
              }}
            >
              MOOD
            </span>
          </button>

          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-black tracking-tight">VoxRelay</h1>
              <span
                className="px-2.5 py-0.5 rounded-full text-xs font-black border-2"
                style={{
                  background: 'var(--btn-primary-bg)',
                  color: 'var(--btn-primary-text)',
                  borderColor: 'var(--border-line)',
                }}
              >
                {MOODS[myMood]?.emoji} {MOODS[myMood]?.name}
              </span>
            </div>
            <p className="text-xs font-medium hidden sm:block" style={{ color: 'var(--text-muted)' }}>
              Active Scene: <strong>{wallpaper ? 'Custom Photo' : activeScene.name}</strong>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setBlendIndex((i) => (i + 1) % BLEND_MODES.length)}
            className="px-3 py-1.5 rounded-xl text-xs font-black toon-btn btn-sec"
            title="Cycle background blend"
          >
            🎨 Blend: {activeBlend.name}
          </button>

          <button
            type="button"
            onClick={handleToggleFocusMode}
            className="px-3 py-1.5 rounded-xl text-xs font-black toon-btn btn-sec flex items-center gap-1.5"
            title="Focus Mode quiets non-urgent alerts"
          >
            <span
              className={`w-2.5 h-2.5 rounded-full border border-[#17172b] ${
                focusMode ? 'bg-amber-400' : 'bg-emerald-400'
              }`}
            />
            <span className="hidden sm:inline">{focusMode ? 'Focus Mode' : 'Available'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowOptionsBar((s) => !s)}
            className="px-3 py-1.5 rounded-xl text-xs font-black toon-btn btn-sec flex items-center gap-1.5"
          >
            <Settings size={14} />
            <span className="hidden sm:inline">Options</span>
          </button>

          <button
            type="button"
            onClick={() => setDarkMode((d) => !d)}
            className="flex items-center gap-1 p-1 rounded-full toon-btn btn-sec"
            title="Switch Light / Dark Mode"
          >
            <span
              className="w-6 h-6 rounded-full flex items-center justify-center text-xs"
              style={
                !darkMode
                  ? {
                      background: 'var(--btn-primary-bg)',
                      color: 'var(--btn-primary-text)',
                      border: '1px solid var(--border-line)',
                    }
                  : {}
              }
            >
              ☀️
            </span>
            <span
              className="w-6 h-6 rounded-full flex items-center justify-center text-xs"
              style={
                darkMode
                  ? {
                      background: 'var(--btn-primary-bg)',
                      color: 'var(--btn-primary-text)',
                      border: '1px solid var(--border-line)',
                    }
                  : {}
              }
            >
              🌙
            </span>
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className="px-3 py-1.5 rounded-xl text-xs font-black toon-btn btn-danger-toon flex items-center gap-1.5"
          >
            <LogOut size={14} />
            <span className="hidden md:inline">Sign Out</span>
          </button>
        </div>
      </header>

      {/* MOOD PICKER DRAWER */}
      <AnimatePresence>
        {showMoodPicker && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-b-2 z-20 shrink-0"
            style={{ background: 'var(--panel-alt)', borderColor: 'var(--border-line)' }}
          >
            <div className="px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-black mono-tag">CHOOSE YOUR CARTOON MOOD LOGO:</span>
              <div className="flex flex-wrap items-center gap-2">
                {Object.values(MOODS).map((m) => (
                  <button
                    key={m.key}
                    type="button"
                    onClick={() => handleMoodChange(m.key)}
                    className={`px-2.5 py-1 rounded-xl text-xs font-black toon-btn ${
                      myMood === m.key ? 'btn-prim' : 'btn-sec'
                    }`}
                  >
                    {m.emoji} {m.name}
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* OPTIONS DRAWER */}
      <AnimatePresence>
        {showOptionsBar && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-b-2 z-20 shrink-0"
            style={{ background: 'var(--panel-alt)', borderColor: 'var(--border-line)' }}
          >
            <div className="px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleToggleSyncBackdrop}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black toon-btn ${
                    currentChatConfig?.sharedBackdrop ? 'btn-prim' : 'btn-sec'
                  }`}
                >
                  Sync Backdrop: {currentChatConfig?.sharedBackdrop ? 'On' : 'Off'}
                </button>
                <button
                  type="button"
                  onClick={handleExportChat}
                  className="px-3 py-1.5 rounded-xl text-xs font-black toon-btn btn-sec"
                >
                  Export Chat JSON
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  setNewDisplayName(currentUser.displayName || '');
                  setWallpaperPreview(userPreferences.wallpaper || '');
                  setIsProfileModalOpen(true);
                  setShowOptionsBar(false);
                }}
                className="px-3.5 py-1.5 rounded-xl text-xs font-black toon-btn btn-acc"
              >
                Edit Profile &amp; Custom Wallpaper
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <SignalingListener
        signalingUrl={process.env.REACT_APP_SIGNAL_URL || 'http://localhost:5000'}
        enableSignalEncryption={true}
        onIncomingCall={handleIncomingCall}
      />

      {/* TOAST NOTIFICATION */}
      <AnimatePresence>
        {notification && (
          <motion.div
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -20, opacity: 0 }}
            className="fixed top-20 right-4 z-50 px-4 py-2.5 rounded-xl border-2 text-xs font-black shadow-[4px_4px_0px_var(--ink)]"
            style={{
              background: notification.type === 'error' ? '#fb7185' : 'var(--btn-primary-bg)',
              color: notification.type === 'error' ? '#ffffff' : 'var(--btn-primary-text)',
              borderColor: 'var(--border-line)',
            }}
          >
            {notification.message}
          </motion.div>
        )}
      </AnimatePresence>

      {/* MAIN SPLIT FLEX WORKSPACE */}
      <div className="flex-1 flex overflow-hidden">
        {/* LEFT SIDEBAR */}
        <aside
          className={`w-full md:w-80 shrink-0 border-r-2 flex flex-col ${
            selectedChatUser ? 'hidden md:flex' : 'flex'
          }`}
          style={{ borderColor: 'var(--border-line)', background: 'var(--panel-bg)' }}
        >
          {/* Segmented Tabs */}
          <div
            className="grid grid-cols-3 border-b-2 text-xs font-black mono-tag shrink-0"
            style={{ borderColor: 'var(--border-line)' }}
          >
            {[
              { key: 'chats', label: 'CHATS' },
              { key: 'online', label: 'ONLINE' },
              { key: 'saved', label: 'SAVED' },
            ].map((t, idx) => {
              const active = sideTab === t.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setSideTab(t.key)}
                  className={`py-2.5 ${idx < 2 ? 'border-r-2' : ''}`}
                  style={{
                    borderColor: 'var(--border-line)',
                    background: active ? 'var(--btn-primary-bg)' : 'var(--panel-bg)',
                    color: active ? 'var(--btn-primary-text)' : 'var(--text-muted)',
                  }}
                >
                  {t.label}
                </button>
              );
            })}
          </div>

          <div className="p-3.5 flex flex-col flex-1 overflow-hidden gap-3">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 opacity-60" size={16} />
              <input
                type="text"
                placeholder="Search friends..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-xl border-2 text-xs font-bold focus:outline-none"
                style={{
                  background: 'var(--panel-alt)',
                  borderColor: 'var(--border-line)',
                  color: 'var(--text-main)',
                }}
              />
            </div>

            {/* Contact List */}
            <div className="flex-1 overflow-y-auto space-y-2 no-scrollbar pr-0.5">
              {filteredUsers.length === 0 ? (
                <p className="text-xs text-center py-8 font-semibold" style={{ color: 'var(--text-muted)' }}>
                  No contacts found
                </p>
              ) : (
                filteredUsers.map((user) => {
                  const isActive = selectedChatUser?.uid === user.uid;
                  const isSaved = savedUids.includes(user.uid);
                  const uMood = MOODS[user.mood] || MOODS.chill;
                  return (
                    <div
                      key={user.uid}
                      onClick={() => setSelectedChatUser(user)}
                      className={`p-2.5 rounded-xl toon-btn ${
                        isActive ? 'btn-prim' : 'btn-sec'
                      } flex items-center gap-3`}
                    >
                      <ContactAvatar user={user} size="md" showStatus={true} />

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-black truncate">{user.displayName || 'User'}</span>
                          <button
                            type="button"
                            onClick={(e) => handleToggleSaveContact(user.uid, e)}
                            title={isSaved ? 'Remove from Saved' : 'Pin to Saved'}
                            className="opacity-70 hover:opacity-100 shrink-0"
                          >
                            <Star size={13} fill={isSaved ? 'currentColor' : 'none'} />
                          </button>
                        </div>
                        <p className="text-xs truncate opacity-80">
                          {uMood.name} · {user.isOnline ? 'Online' : 'Offline'}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Scene & App Theme Picker */}
            <div
              className="p-2.5 rounded-xl border-2 space-y-2 shrink-0"
              style={{ background: 'var(--panel-alt)', borderColor: 'var(--border-line)' }}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-black mono-tag">SCENE &amp; APP THEME</span>
                <span className="text-xs font-bold" style={{ color: 'var(--text-muted)' }}>
                  {activeScene.short}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {Object.values(SCENE_PALETTES).map((s) => (
                  <button
                    key={s.key}
                    type="button"
                    onClick={() => handleSelectScene(s.key)}
                    title={s.name}
                    className="h-10 rounded-lg border-2 bg-cover bg-center transition-transform hover:scale-105"
                    style={{
                      backgroundImage: `url(${s.url})`,
                      borderColor:
                        effectiveSceneKey === s.key && !wallpaper
                          ? 'var(--btn-primary-bg)'
                          : 'var(--border-line)',
                      transform: effectiveSceneKey === s.key && !wallpaper ? 'scale(1.04)' : 'scale(1)',
                    }}
                  />
                ))}
              </div>
            </div>
          </div>
        </aside>

        {/* RIGHT: FULL-BLEED HORIZONTAL SCENIC CHAT STAGE */}
        <main
          className={`flex-1 flex flex-col chat-scenic min-w-0 ${
            selectedChatUser ? 'flex' : 'hidden md:flex'
          }`}
        >
          <div className="chat-scenic-blend" />

          {!selectedChatUser ? (
            <div className="relative z-10 flex-1 flex items-center justify-center p-6">
              <div
                className="toon-card rounded-2xl p-8 max-w-sm text-center space-y-3"
                style={{ background: 'var(--panel-glass)' }}
              >
                <div className="w-14 h-14 rounded-2xl toon-btn btn-prim mx-auto flex items-center justify-center">
                  <MoodAvatar mood={myMood} className="w-9 h-9" />
                </div>
                <h2 className="text-lg font-black">Pick a friend to start chatting</h2>
                <p className="text-xs font-medium leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                  Switch scenes anytime in the sidebar—the entire app adapts automatically to match your backdrop.
                </p>
              </div>
            </div>
          ) : (
            <>
              {/* Frosted Chat Header */}
              <div
                className="relative z-20 px-4 sm:px-6 py-3 border-b-2 flex flex-wrap items-center justify-between gap-2 backdrop-blur-md"
                style={{ borderColor: 'var(--border-line)', background: 'var(--panel-glass)' }}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => setSelectedChatUser(null)}
                    className="md:hidden p-2 rounded-xl toon-btn btn-sec"
                    aria-label="Back to contacts"
                  >
                    <ArrowLeft size={16} />
                  </button>

                  <ContactAvatar user={selectedChatUser} size="md" showStatus={true} />

                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h2 className="text-base font-black truncate">{selectedChatUser.displayName}</h2>
                      <span
                        className={`px-2 py-0.5 rounded-full border-2 text-xs font-black ${
                          selectedChatUser.isOnline ? 'bg-emerald-400 text-[#052e16]' : 'bg-slate-300 text-slate-800'
                        }`}
                        style={{ borderColor: 'var(--border-line)' }}
                      >
                        {selectedChatUser.isOnline ? 'Online' : 'Offline'}
                      </span>
                    </div>
                    <p className="text-xs font-semibold truncate" style={{ color: 'var(--text-muted)' }}>
                      {(MOODS[selectedChatUser.mood] || MOODS.chill).emoji}{' '}
                      {(MOODS[selectedChatUser.mood] || MOODS.chill).label}
                      {selectedChatUser.focusMode ? ' · 🌙 Focus Mode' : ''}
                      {isRecipientTyping ? ' • typing...' : ''}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowSummary((s) => !s)}
                    className="px-3 py-1.5 rounded-xl text-xs font-black toon-btn btn-acc flex items-center gap-1"
                  >
                    <Sparkles size={13} />
                    <span>Catch Up</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setCallInitialVideo(false);
                      setShowCallUI(true);
                    }}
                    className="px-3 py-1.5 rounded-xl text-xs font-black toon-btn btn-sec flex items-center gap-1.5"
                  >
                    <PhoneCall size={14} />
                    <span className="hidden sm:inline">Audio</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setCallInitialVideo(true);
                      setShowCallUI(true);
                    }}
                    className="px-3 py-1.5 rounded-xl text-xs font-black toon-btn btn-prim flex items-center gap-1.5"
                  >
                    <Video size={14} />
                    <span className="hidden sm:inline">Video Call</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsDisappearingModalOpen(true)}
                    className={`p-2 rounded-xl toon-btn ${
                      currentChatConfig?.disappearingMessages?.duration > 0 ? 'btn-prim' : 'btn-sec'
                    }`}
                    title="Disappearing Messages"
                  >
                    <Clock size={15} />
                  </button>
                </div>
              </div>

              {/* Messages Stream */}
              <div className="flex-1 px-4 sm:px-6 py-4 space-y-3 overflow-y-auto relative z-10 no-scrollbar">
                {/* Dynamic Thread Catch-Up Card */}
                {showSummary && (
                  <div
                    className="p-3.5 rounded-2xl border-2 shadow-[3px_3px_0px_var(--ink)] text-xs space-y-1.5"
                    style={{ background: 'var(--panel-bg)', borderColor: 'var(--border-line)' }}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-black">✨ Thread Catch-Up</span>
                      <button type="button" onClick={() => setShowSummary(false)} className="font-bold">
                        ✕
                      </button>
                    </div>
                    <ul className="list-disc pl-4 space-y-0.5 font-medium" style={{ color: 'var(--text-muted)' }}>
                      {threadSummary.map((line, i) => (
                        <li key={i}>{line}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="flex justify-center">
                  <span
                    className="px-3.5 py-0.5 rounded-full border-2 text-xs font-black shadow-[2px_2px_0px_var(--ink)]"
                    style={{
                      background: 'var(--panel-bg)',
                      borderColor: 'var(--border-line)',
                      color: 'var(--text-main)',
                    }}
                  >
                    Today
                  </span>
                </div>

                {loadingChat ? (
                  <div className="flex justify-center p-6">
                    <span
                      className="px-4 py-2 rounded-xl border-2 text-xs font-bold"
                      style={{ background: 'var(--panel-bg)', borderColor: 'var(--border-line)' }}
                    >
                      Loading messages...
                    </span>
                  </div>
                ) : (
                  (messages || []).map((msg) => {
                    const isMe = msg.senderId === currentUser.uid;
                    const chatRoomId = [currentUser.uid, selectedChatUser.uid].sort().join('_');
                    const text = msg.type === 'text' ? decryptMessage(msg.text, chatRoomId) : '';
                    const voiceTranscript =
                      msg.type === 'audio' && msg.transcript
                        ? decryptMessage(msg.transcript, chatRoomId)
                        : '';
                    const isTranscriptOpen = Boolean(openTranscripts[msg.id]);

                    return (
                      <motion.div
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.16 }}
                        key={msg.id}
                        className={`flex w-full group ${isMe ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`flex items-end gap-2 max-w-[82%] sm:max-w-[72%] ${
                            isMe ? 'flex-row-reverse' : 'flex-row'
                          }`}
                        >
                          {/* Bubble */}
                          <div
                            className={`px-4 py-2.5 rounded-2xl border-2 shadow-[3px_3px_0px_var(--ink)] text-sm space-y-1.5 ${
                              isMe ? 'rounded-br-sm' : 'rounded-bl-sm'
                            }`}
                            style={{
                              background: isMe ? 'var(--bubble-out)' : 'var(--bubble-in)',
                              color: isMe ? 'var(--bubble-out-text)' : 'var(--bubble-in-text)',
                              borderColor: 'var(--border-line)',
                            }}
                          >
                            {msg.priority === 'urgent' && (
                              <span className="inline-block px-2 py-0.5 rounded-full bg-[#fb7185] text-white border border-[#17172b] text-[10px] font-black">
                                ⚡ URGENT PING
                              </span>
                            )}
                            {msg.priority === 'gentle' && (
                              <span className="inline-block px-2 py-0.5 rounded-full bg-white/85 text-[#17172b] border border-[#17172b] text-[10px] font-black">
                                🍃 GENTLE
                              </span>
                            )}

                            {msg.replyTo && (
                              <div
                                className="px-2.5 py-1.5 rounded-xl border text-xs"
                                style={{
                                  background: 'var(--panel-alt)',
                                  borderColor: 'var(--border-line)',
                                  color: 'var(--text-main)',
                                }}
                              >
                                <span className="font-black">{msg.replyTo.senderName}</span>
                                <p className="truncate opacity-75">
                                  {msg.replyTo.fileType ? 'Attachment' : 'Message'}
                                </p>
                              </div>
                            )}

                            {msg.type === 'text' && msg.whisper && !isMe && whisperTimers[msg.id] === undefined && !msg.deleted ? (
                              <button
                                type="button"
                                onClick={() => handleRevealWhisper(msg)}
                                className="px-3 py-2 rounded-xl border-2 text-xs font-black flex items-center gap-2 toon-btn btn-acc"
                              >
                                <span>🤫</span>
                                <span>Tap to peek whisper (burns in 15s)</span>
                              </button>
                            ) : msg.type === 'text' ? (
                              <div className="space-y-1">
                                {msg.whisper && !msg.deleted && (
                                  <span className="inline-block px-2 py-0.5 rounded-full border border-[#17172b] bg-white/85 text-[#17172b] text-[10px] font-black">
                                    🤫 {whisperTimers[msg.id] !== undefined ? `Burns in ${whisperTimers[msg.id]}s` : 'Whisper (15s burn)'}
                                  </span>
                                )}
                                <p className="font-semibold leading-relaxed break-words whitespace-pre-wrap">{text}</p>
                              </div>
                            ) : null}

                            {msg.type === 'file' && msg.fileType?.startsWith('image/') && (
                              <img
                                src={msg.fileUrl}
                                alt="Shared attachment"
                                onClick={() => setViewingMessage(msg)}
                                className="rounded-xl max-h-72 w-full object-cover cursor-pointer border-2"
                                style={{ borderColor: 'var(--border-line)' }}
                              />
                            )}

                            {msg.type === 'file' && !msg.fileType?.startsWith('image/') && (
                              <div
                                className="flex items-center gap-3 p-2.5 rounded-xl border"
                                style={{ background: 'var(--panel-alt)', borderColor: 'var(--border-line)' }}
                              >
                                <File size={20} className="shrink-0" />
                                <div className="overflow-hidden flex-1">
                                  <p className="truncate text-xs font-black">
                                    {decryptMessage(msg.fileName, chatRoomId)}
                                  </p>
                                  <div className="flex items-center gap-2 mt-0.5 text-xs opacity-75">
                                    {msg.fileSize && <span>{formatFileSize(msg.fileSize)}</span>}
                                    {msg.allowDownload !== false && (
                                      <button
                                        type="button"
                                        onClick={() => window.open(msg.fileUrl, '_blank')}
                                        className="underline font-bold inline-flex items-center gap-1"
                                      >
                                        <Download size={11} /> Download
                                      </button>
                                    )}
                                  </div>
                                </div>
                              </div>
                            )}

                            {msg.type === 'audio' && (
                              <div className="space-y-2">
                                <div className="flex flex-wrap items-center gap-2">
                                  <audio src={msg.fileUrl} controls className="h-8 w-52 sm:w-60" />
                                  {voiceTranscript && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setOpenTranscripts((prev) => ({ ...prev, [msg.id]: !prev[msg.id] }))
                                      }
                                      className="px-2 py-1 rounded-lg text-[11px] font-black toon-btn btn-sec inline-flex items-center gap-1"
                                    >
                                      <FileText size={11} />
                                      <span>Transcript</span>
                                    </button>
                                  )}
                                </div>
                                {voiceTranscript && isTranscriptOpen && (
                                  <p
                                    className="px-2.5 py-1.5 rounded-xl border text-xs font-medium"
                                    style={{
                                      background: 'var(--panel-alt)',
                                      borderColor: 'var(--border-line)',
                                      color: 'var(--text-main)',
                                    }}
                                  >
                                    “{voiceTranscript}”
                                  </p>
                                )}
                              </div>
                            )}

                            {msg.reactions && Object.keys(msg.reactions).length > 0 && (
                              <div className="flex flex-wrap gap-1 pt-0.5">
                                {Object.entries(msg.reactions).map(([em, uids]) => {
                                  const reacted = Array.isArray(uids) && uids.includes(currentUser.uid);
                                  return (
                                    <button
                                      key={em}
                                      type="button"
                                      onClick={() => handleToggleReaction(msg, em)}
                                      className="px-1.5 py-0.5 rounded-full border border-[#17172b] text-[11px] font-black"
                                      style={{
                                        background: reacted ? 'var(--btn-primary-bg)' : 'var(--panel-alt)',
                                        color: reacted ? 'var(--btn-primary-text)' : 'var(--text-main)',
                                      }}
                                    >
                                      {em} {uids.length}
                                    </button>
                                  );
                                })}
                              </div>
                            )}

                            <div className="text-[11px] font-bold opacity-75 tabular-nums flex justify-end items-center gap-1">
                              <span>
                                {new Date(msg.timestamp).toLocaleTimeString([], {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </span>
                              {isMe && (msg.read ? <CheckCheck size={13} /> : <Check size={13} />)}
                            </div>
                          </div>

                          {/* Hover Actions + Quick Reaction Strip */}
                          <div className="opacity-0 group-hover:opacity-100 transition-opacity flex flex-col gap-1 mb-1">
                            <div className="flex items-center gap-0.5 p-0.5 rounded-lg border-2" style={{ background: 'var(--panel-bg)', borderColor: 'var(--border-line)' }}>
                              {['🔥', '👍', '❤️', '😂'].map((em) => (
                                <button
                                  key={em}
                                  type="button"
                                  onClick={() => handleToggleReaction(msg, em)}
                                  className="w-5 h-5 text-xs hover:scale-125 transition-transform"
                                  title={`React ${em}`}
                                >
                                  {em}
                                </button>
                              ))}
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                setReplyingTo({
                                  id: msg.id,
                                  senderId: msg.senderId,
                                  senderName: isMe ? 'You' : selectedChatUser.displayName,
                                  fileType: msg.fileType || null,
                                  text: msg.text || null,
                                })
                              }
                              className="p-1.5 rounded-lg toon-btn btn-sec"
                              title="Reply"
                            >
                              <CornerUpLeft size={12} />
                            </button>
                            {msg.allowForward !== false && (
                              <button
                                type="button"
                                onClick={() => {
                                  setMessageToForward(msg);
                                  setIsForwarding(true);
                                }}
                                className="p-1.5 rounded-lg toon-btn btn-sec"
                                title="Forward"
                              >
                                <Share size={12} />
                              </button>
                            )}
                            {isMe && (
                              <button
                                type="button"
                                onClick={() => setMessageToDelete(msg)}
                                className="p-1.5 rounded-lg toon-btn btn-danger-toon"
                                title="Delete"
                              >
                                <Trash2 size={12} />
                              </button>
                            )}
                          </div>
                        </div>
                      </motion.div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Frosted Composer Dock */}
              <div
                className="relative z-20 px-4 sm:px-6 py-3 border-t-2 space-y-2 backdrop-blur-md"
                style={{ borderColor: 'var(--border-line)', background: 'var(--panel-glass)' }}
              >
                {replyingTo && (
                  <div
                    className="flex justify-between items-center px-3 py-2 rounded-xl border-2 text-xs"
                    style={{ background: 'var(--panel-bg)', borderColor: 'var(--border-line)' }}
                  >
                    <div>
                      <span className="font-black">Replying to {replyingTo.senderName}</span>
                      <p className="opacity-70 truncate max-w-xs">Message</p>
                    </div>
                    <button type="button" onClick={() => setReplyingTo(null)} className="p-1 font-black">
                      <X size={14} />
                    </button>
                  </div>
                )}

                {showEmojiBar && (
                  <div
                    className="flex flex-wrap items-center gap-1.5 p-2 rounded-xl border-2"
                    style={{ background: 'var(--panel-bg)', borderColor: 'var(--border-line)' }}
                  >
                    {['😂', '🔥', '❤️', '🙌', '🥳', '✨', '👍', '🤯', '😴', '🎮', '☕', '🚀'].map((em) => (
                      <button
                        key={em}
                        type="button"
                        onClick={() => handleTypingChange(newMessage + em)}
                        className="w-8 h-8 rounded-lg hover:scale-110 transition-transform text-base flex items-center justify-center"
                        style={{ background: 'var(--panel-alt)' }}
                      >
                        {em}
                      </button>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-black" style={{ color: 'var(--text-muted)' }}>
                      Delivery:
                    </span>
                    {[
                      { key: 'normal', label: '💬 Normal' },
                      { key: 'gentle', label: '🍃 Gentle' },
                      { key: 'urgent', label: '⚡ Urgent' },
                    ].map((p) => (
                      <button
                        key={p.key}
                        type="button"
                        onClick={() => setDeliveryPriority(p.key)}
                        className="px-2.5 py-0.5 rounded-full text-xs font-black border"
                        style={{
                          borderColor: 'var(--border-line)',
                          background: deliveryPriority === p.key ? 'var(--btn-primary-bg)' : 'var(--panel-bg)',
                          color: deliveryPriority === p.key ? 'var(--btn-primary-text)' : 'var(--text-main)',
                        }}
                      >
                        {p.label}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setIsWhisper((w) => !w)}
                      className="px-2.5 py-0.5 rounded-full text-xs font-black border"
                      style={{
                        borderColor: 'var(--border-line)',
                        background: isWhisper ? 'var(--btn-acc-bg)' : 'var(--panel-bg)',
                        color: isWhisper ? 'var(--btn-acc-text)' : 'var(--text-main)',
                      }}
                      title="Recipient taps to peek; burns 15 seconds after opening"
                    >
                      🤫 Whisper (15s)
                    </button>
                  </div>
                  <span className="text-xs font-bold" style={{ color: 'var(--text-muted)' }}>
                    Timer:{' '}
                    {currentChatConfig?.disappearingMessages?.duration === 86400000
                      ? '24h'
                      : currentChatConfig?.disappearingMessages?.duration === 604800000
                      ? '7d'
                      : 'Off'}
                  </span>
                </div>

                <form onSubmit={handleSendMessage} className="flex items-end gap-2">
                  <input type="file" ref={fileInputRef} className="hidden" onChange={handleFileSelect} />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current.click()}
                    aria-label="Attach file"
                    className="w-10 h-10 rounded-xl toon-btn btn-sec flex items-center justify-center shrink-0"
                  >
                    <Paperclip size={18} />
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowEmojiBar((s) => !s)}
                    aria-label="Insert emoji"
                    className="w-10 h-10 rounded-xl toon-btn btn-sec flex items-center justify-center shrink-0 text-base"
                  >
                    😊
                  </button>

                  <textarea
                    ref={textareaRef}
                    value={newMessage}
                    onChange={(e) => handleTypingChange(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleSendMessage(e);
                      }
                    }}
                    placeholder={isRecording ? 'Recording voice note & transcript...' : 'Write a message...'}
                    className="flex-1 px-4 py-2.5 rounded-xl border-2 text-sm font-semibold max-h-32 resize-none focus:outline-none"
                    style={{
                      background: 'var(--panel-bg)',
                      borderColor: 'var(--border-line)',
                      color: 'var(--text-main)',
                    }}
                    rows={1}
                    disabled={isRecording}
                  />

                  {newMessage.trim() ? (
                    <button
                      type="submit"
                      aria-label="Send message"
                      className="px-4 py-2.5 rounded-xl text-xs font-black toon-btn btn-prim flex items-center gap-1.5 shrink-0"
                    >
                      <Send size={16} />
                      <span>Send</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={isRecording ? handleStopRecording : handleStartRecording}
                      aria-label={isRecording ? 'Stop recording' : 'Record voice note'}
                      className={`w-10 h-10 rounded-xl toon-btn flex items-center justify-center shrink-0 ${
                        isRecording ? 'btn-danger-toon animate-pulse' : 'btn-prim'
                      }`}
                    >
                      {isRecording ? <Square size={18} /> : <Mic size={18} />}
                    </button>
                  )}
                </form>
              </div>
            </>
          )}
        </main>
      </div>

      {/* --- PROFILE & CUSTOM WALLPAPER SETTINGS MODAL --- */}
      <AnimatePresence>
        {isProfileModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-md toon-card rounded-2xl flex flex-col max-h-[85vh] overflow-hidden"
            >
              <div
                className="flex justify-between items-center px-6 py-4 border-b-2 shrink-0"
                style={{ borderColor: 'var(--border-line)' }}
              >
                <h2 className="text-lg font-black">Profile &amp; Preferences</h2>
                <button
                  type="button"
                  onClick={() => setIsProfileModalOpen(false)}
                  className="p-1.5 rounded-xl toon-btn btn-sec"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 no-scrollbar">
                <form id="settings-form" onSubmit={handleProfileUpdate} className="space-y-5">
                  <div className="flex justify-center">
                    <div
                      onClick={() => profilePicInputRef.current.click()}
                      className="relative w-24 h-24 rounded-2xl cursor-pointer overflow-hidden group border-2 flex items-center justify-center"
                      style={{ background: 'var(--panel-alt)', borderColor: 'var(--border-line)' }}
                    >
                      {profilePicPreview || currentUser.photoURL ? (
                        <img
                          src={profilePicPreview || currentUser.photoURL}
                          alt="Avatar"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <MoodAvatar mood={myMood} className="w-14 h-14" />
                      )}
                      <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <Camera className="text-white w-7 h-7" />
                      </div>
                    </div>
                    <input
                      type="file"
                      ref={profilePicInputRef}
                      className="hidden"
                      accept="image/*"
                      onChange={(e) => {
                        if (e.target.files[0]) {
                          setProfilePicFile(e.target.files[0]);
                          setProfilePicPreview(URL.createObjectURL(e.target.files[0]));
                        }
                      }}
                    />
                  </div>

                  <div>
                    <label className="text-xs font-black uppercase tracking-wider">Display Name</label>
                    <input
                      type="text"
                      value={newDisplayName}
                      onChange={(e) => setNewDisplayName(e.target.value)}
                      className="w-full mt-1.5 px-3.5 py-2.5 rounded-xl border-2 text-sm font-semibold focus:outline-none"
                      style={{
                        background: 'var(--panel-alt)',
                        borderColor: 'var(--border-line)',
                        color: 'var(--text-main)',
                      }}
                    />
                  </div>

                  <div>
                    <label className="text-xs font-black uppercase tracking-wider">
                      Custom Wallpaper (Auto-adapts App Colors!)
                    </label>
                    <div className="flex gap-2 mt-2">
                      <input
                        type="file"
                        ref={wallpaperInputRef}
                        className="hidden"
                        accept="image/*"
                        onChange={(e) => {
                          if (e.target.files[0]) {
                            setWallpaperFile(e.target.files[0]);
                            setWallpaperPreview(URL.createObjectURL(e.target.files[0]));
                          }
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => wallpaperInputRef.current.click()}
                        className="px-4 py-2 rounded-xl text-xs font-black toon-btn btn-sec"
                      >
                        Upload Wallpaper
                      </button>
                      {(wallpaperPreview || wallpaper) && (
                        <button
                          type="button"
                          onClick={() => {
                            setWallpaperFile(null);
                            setWallpaperPreview('');
                            setWallpaper('');
                          }}
                          className="px-4 py-2 rounded-xl text-xs font-black toon-btn btn-danger-toon"
                        >
                          Use Scene Instead
                        </button>
                      )}
                    </div>
                    {(wallpaperPreview || wallpaper) && (
                      <img
                        src={wallpaperPreview || wallpaper}
                        alt="Wallpaper preview"
                        className="mt-3 h-24 w-full object-cover rounded-xl border-2"
                        style={{ borderColor: 'var(--border-line)' }}
                      />
                    )}
                  </div>

                  <div>
                    <label className="text-xs font-black uppercase tracking-wider flex items-center gap-1">
                      <Database size={12} /> Backup Frequency
                    </label>
                    <select
                      value={selectedBackupFrequency}
                      onChange={(e) => setSelectedBackupFrequency(e.target.value)}
                      className="w-full mt-1.5 px-3.5 py-2.5 rounded-xl border-2 text-sm font-semibold focus:outline-none"
                      style={{
                        background: 'var(--panel-alt)',
                        borderColor: 'var(--border-line)',
                        color: 'var(--text-main)',
                      }}
                    >
                      <option value="off">Off</option>
                      <option value="daily">Daily</option>
                      <option value="weekly">Weekly</option>
                    </select>
                  </div>
                </form>
              </div>

              <div
                className="p-4 border-t-2 shrink-0"
                style={{ borderColor: 'var(--border-line)' }}
              >
                <button
                  type="submit"
                  form="settings-form"
                  disabled={isUpdatingProfile}
                  className="w-full py-3 rounded-xl text-sm font-black toon-btn btn-prim flex items-center justify-center gap-2"
                >
                  <Save size={16} />
                  <span>{isUpdatingProfile ? 'Saving...' : 'Save & Apply'}</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* --- DISAPPEARING MESSAGES MODAL --- */}
      <AnimatePresence>
        {isDisappearingModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-sm p-6 rounded-2xl toon-card space-y-4"
            >
              <div className="text-center space-y-1">
                <h3 className="font-black text-lg">Disappearing Messages</h3>
                <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                  Choose how long new messages stay visible
                </p>
              </div>

              <div className="space-y-2">
                {Object.entries(disappearingMessageDurations).map(([key, val]) => {
                  const active = currentChatConfig?.disappearingMessages?.duration === val.duration;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={async () => {
                        const chatRoomId = [currentUser.uid, selectedChatUser.uid].sort().join('_');
                        await setDoc(
                          doc(db, 'chats', chatRoomId),
                          { disappearingMessages: { duration: val.duration } },
                          { merge: true }
                        );
                        setIsDisappearingModalOpen(false);
                      }}
                      className={`w-full text-left p-3.5 rounded-xl toon-btn ${
                        active ? 'btn-prim' : 'btn-sec'
                      } flex justify-between items-center font-bold text-sm`}
                    >
                      <span>{val.label}</span>
                      {active && <Check size={16} />}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setIsDisappearingModalOpen(false)}
                className="w-full py-2.5 rounded-xl text-xs font-black toon-btn btn-sec"
              >
                Cancel
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* --- SEND FILE CONFIRMATION MODAL --- */}
      <AnimatePresence>
        {fileToSend && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
            <motion.div
              initial={{ y: 16, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              className="w-full max-w-sm p-6 rounded-2xl toon-card space-y-4"
            >
              <h3 className="font-black text-lg">Send Attachment?</h3>

              <div
                className="rounded-xl p-4 border-2 space-y-3"
                style={{ background: 'var(--panel-alt)', borderColor: 'var(--border-line)' }}
              >
                {filePreview ? (
                  <img src={filePreview} alt="Preview" className="max-h-48 mx-auto rounded-lg" />
                ) : (
                  <div className="flex justify-center py-6">
                    <File size={44} className="opacity-60" />
                  </div>
                )}
                <p className="text-xs truncate text-center font-bold">{fileToSend.name}</p>

                <div className="space-y-2 border-t pt-2.5" style={{ borderColor: 'var(--border-line)' }}>
                  <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={allowDownload}
                      onChange={(e) => setAllowDownload(e.target.checked)}
                    />
                    Allow Download
                  </label>
                  <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={allowForward}
                      onChange={(e) => setAllowForward(e.target.checked)}
                    />
                    Allow Forward
                  </label>
                </div>
              </div>

              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setFileToSend(null)}
                  className="flex-1 py-2.5 rounded-xl text-xs font-black toon-btn btn-sec"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmSendFile}
                  className="flex-1 py-2.5 rounded-xl text-xs font-black toon-btn btn-prim"
                >
                  Send
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* --- FORWARDING MODAL --- */}
      <AnimatePresence>
        {isForwarding && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
            <motion.div
              initial={{ y: 16, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              className="w-full max-w-sm p-6 rounded-2xl toon-card space-y-4"
            >
              <div className="flex justify-between items-center">
                <h3 className="font-black text-lg">Forward to...</h3>
                <button type="button" onClick={() => setIsForwarding(false)}>
                  <X size={18} />
                </button>
              </div>
              <div className="max-h-60 overflow-y-auto space-y-2 no-scrollbar">
                {users.map((u) => (
                  <button
                    key={u.uid}
                    type="button"
                    onClick={() => handleForwardMessage(u)}
                    className="w-full flex items-center p-2.5 rounded-xl toon-btn btn-sec text-left gap-3"
                  >
                    <ContactAvatar user={u} size="sm" showStatus={false} />
                    <span className="text-sm font-bold truncate">{u.displayName}</span>
                  </button>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* --- IN-APP DELETE MESSAGE CONFIRMATION MODAL --- */}
      <AnimatePresence>
        {messageToDelete && (
          <div
            onClick={() => setMessageToDelete(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm p-6 rounded-2xl toon-card space-y-4"
            >
              <div className="space-y-1">
                <h3 className="font-black text-lg">Delete message?</h3>
                <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                  This replaces the message with &ldquo;This message was deleted.&rdquo; for everyone in this chat.
                </p>
              </div>
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setMessageToDelete(null)}
                  className="flex-1 py-2.5 rounded-xl text-xs font-black toon-btn btn-sec"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDeleteMessage}
                  className="flex-1 py-2.5 rounded-xl text-xs font-black toon-btn btn-danger-toon"
                >
                  Delete
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* --- IMAGE LIGHTBOX MODAL --- */}
      <AnimatePresence>
        {viewingMessage && (
          <div
            onClick={() => setViewingMessage(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="max-w-3xl w-full toon-card rounded-2xl overflow-hidden"
            >
              <div
                className="px-4 py-3 border-b-2 flex items-center justify-between"
                style={{ borderColor: 'var(--border-line)' }}
              >
                <span className="text-sm font-black">Shared Image</span>
                <div className="flex items-center gap-2">
                  {viewingMessage.allowDownload !== false && (
                    <button
                      type="button"
                      onClick={() => window.open(viewingMessage.fileUrl, '_blank')}
                      className="px-3 py-1 rounded-lg text-xs font-black toon-btn btn-prim"
                    >
                      Open Original
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setViewingMessage(null)}
                    className="p-1.5 rounded-lg toon-btn btn-sec"
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>
              <div className="p-3 bg-black flex items-center justify-center">
                <img
                  src={viewingMessage.fileUrl}
                  alt="Full preview"
                  className="max-h-[75vh] w-auto object-contain rounded-lg"
                />
              </div>
            </div>
          </div>
        )}
      </AnimatePresence>

      {/* --- CALL UI OVERLAY --- */}
      <AnimatePresence>
        {showCallUI && selectedChatUser && (
          <CallUI
            otherUserId={selectedChatUser.uid}
            otherUserName={selectedChatUser.displayName}
            otherUserPhoto={selectedChatUser.photoURL}
            otherUserMood={selectedChatUser.mood || 'chill'}
            incomingCallData={incomingCallData}
            initialVideo={callInitialVideo}
            onClose={() => {
              setShowCallUI(false);
              setIncomingCallData(null);
              setCallInitialVideo(false);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

export default Dashboard;
