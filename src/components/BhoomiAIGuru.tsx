import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  Calendar,
  Droplets,
  History,
  MapPin,
  Mic,
  MicOff,
  Plus,
  RefreshCw,
  Send,
  Sparkles,
  Sprout,
  Square,
  Volume2,
  X,
  Zap,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext';
import { LANGUAGE_OPTIONS } from '../i18n';
import { apiRequest } from '../services/api';
import type { AIConversation, AIMessage, LandListing } from '../types';
import {
  formatAcresValue,
  formatMonthlyPriceDisplay,
  listingHasBorewell,
} from '../utils/listingFormat';

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionResultEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface SpeechRecognitionResultEvent {
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      [subIndex: number]: { transcript: string };
    };
  };
}

interface BhoomiAIGuruProps {
  externalConversationId?: string | null;
  onExternalConversationHandled?: () => void;
  externalOpenSignal?: number;
  onViewLand: (listingId: string) => void;
}

const SUGGESTED_QUESTIONS = [
  'Find agricultural land',
  'Find commercial land',
  'Find poultry farms',
  'Find warehouses',
  'Find lands under ₹20,000',
  'Find lands with borewell',
  'How to add a land listing?',
  'How to send a rent request?',
  'How to create a digital agreement?',
];

function stripMarkdownForSpeech(text: string): string {
  return text.replace(/[*_#`~]+/g, '').replace(/\s+/g, ' ').trim();
}

export function BhoomiAIGuru({
  externalConversationId,
  onExternalConversationHandled,
  externalOpenSignal,
  onViewLand,
}: BhoomiAIGuruProps) {
  const { t } = useTranslation();
  const { userId, language } = useAuth();

  const [open, setOpen] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [conversations, setConversations] = useState<AIConversation[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<AIMessage[]>([]);

  const [inputText, setInputText] = useState('');
  const [wasVoiceInput, setWasVoiceInput] = useState(false);
  const [listening, setListening] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [lastFailedText, setLastFailedText] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  const currentSpeechLocale =
    LANGUAGE_OPTIONS.find((l) => l.code === language)?.speechLocale || 'en-IN';

  const speechSupported =
    typeof window !== 'undefined' &&
    Boolean(
      (window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown })
        .SpeechRecognition ||
        (window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown })
          .webkitSpeechRecognition
    );

  useEffect(() => {
    if (externalOpenSignal && externalOpenSignal > 0) {
      setOpen(true);
    }
  }, [externalOpenSignal]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  useEffect(() => {
    if (open && userId) {
      apiRequest<{ conversations: AIConversation[] }>('/api/ai/conversations')
        .then((res) => setConversations(res.conversations || []))
        .catch(() => {});
    }
  }, [open, userId]);

  const loadConversation = async (id: string) => {
    setErrorMsg('');
    try {
      const res = await apiRequest<{ messages: AIMessage[] }>(`/api/ai/conversations/${id}`);
      setConversationId(id);
      setMessages(res.messages || []);
      setShowHistory(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to load conversation.');
    }
  };

  useEffect(() => {
    if (externalConversationId) {
      setOpen(true);
      loadConversation(externalConversationId).finally(() => {
        onExternalConversationHandled?.();
      });
    }
  }, [externalConversationId, onExternalConversationHandled]);

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const loadVoices = () => {
      window.speechSynthesis.getVoices();
    };
    loadVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', loadVoices);
    };
  }, []);

  const stopAudioPlayback = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  };

  const speakText = (text: string, overrideLangCode?: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setErrorMsg('Text-to-speech is not supported in this browser.');
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const cleaned = stripMarkdownForSpeech(text);
      if (!cleaned) return;
      const targetCode = overrideLangCode || language;
      const targetLocale =
        LANGUAGE_OPTIONS.find((l) => l.code === targetCode)?.speechLocale || currentSpeechLocale;

      const utterance = new SpeechSynthesisUtterance(cleaned);
      utterance.lang = targetLocale;
      const voices = window.speechSynthesis.getVoices();
      const match =
        voices.find((v) => v.lang.toLowerCase() === targetLocale.toLowerCase()) ||
        voices.find((v) => v.lang.toLowerCase().startsWith(targetCode.toLowerCase()));
      if (match) utterance.voice = match;
      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);
      window.speechSynthesis.speak(utterance);
    } catch {
      setIsSpeaking(false);
    }
  };

  const startVoiceRecording = () => {
    setErrorMsg('');
    stopAudioPlayback();

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setErrorMsg(t('ai.micUnsupported'));
      return;
    }

    try {
      const recognition = new SpeechRec();
      recognition.lang = currentSpeechLocale;
      recognition.interimResults = true;
      recognition.continuous = true;

      const baseText = inputText ? inputText.trim() : '';

      recognition.onresult = (event: SpeechRecognitionResultEvent) => {
        let finalPart = '';
        let interim = '';
        for (let i = 0; i < event.results.length; i++) {
          const piece = event.results[i][0]?.transcript || '';
          if (event.results[i].isFinal) {
            finalPart += `${piece} `;
          } else {
            interim += piece;
          }
        }
        const combined = [baseText, finalPart.trim(), interim.trim()]
          .filter(Boolean)
          .join(' ')
          .replace(/\s+/g, ' ');
        setInputText(combined);
        setWasVoiceInput(true);
      };

      recognition.onerror = (event) => {
        setListening(false);
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setErrorMsg(
            t(
              'ai.micPermissionDenied',
              'Microphone permission was denied. Please allow microphone access in your browser settings or type your message.'
            )
          );
        } else if (event.error === 'no-speech') {
          setErrorMsg(
            t('ai.micNoSpeech', 'No speech was detected. Tap the microphone and speak clearly.')
          );
        } else if (event.error === 'audio-capture') {
          setErrorMsg(
            t('ai.micNotFound', 'No microphone was detected on this device. Please type your message.')
          );
        } else if (event.error === 'network') {
          setErrorMsg(
            t('ai.micNetworkError', 'Voice recognition needs an internet connection. Please try again.')
          );
        } else if (event.error !== 'aborted') {
          setErrorMsg(t('ai.micError'));
        }
      };

      recognition.onend = () => {
        setListening(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
      setListening(true);
    } catch {
      setListening(false);
      setErrorMsg(t('ai.micError'));
    }
  };

  const stopVoiceRecording = () => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore stop errors
    }
    setListening(false);
  };

  const sendMessage = async (
    textToSend?: string,
    options?: { fromSuggestion?: boolean; isRetry?: boolean }
  ) => {
    const cleanText = (textToSend ?? inputText).trim();
    if (!cleanText || sending) return;

    if (listening) stopVoiceRecording();
    setErrorMsg('');
    setLastFailedText(null);
    setShowSuggestions(false);
    setSending(true);

    const isVoice = options?.fromSuggestion ? false : wasVoiceInput;
    const isRetry = Boolean(options?.isRetry);

    const historyBase =
      isRetry &&
      messages.length > 0 &&
      messages[messages.length - 1].role === 'user' &&
      messages[messages.length - 1].content === cleanText
        ? messages.slice(0, -1)
        : messages;

    const historyPayload = historyBase.slice(-10).map((m) => ({
      role: m.role,
      content: m.content,
    }));

    if (!isRetry) {
      const userMsg: AIMessage = {
        role: 'user',
        content: cleanText,
        voice_transcript: isVoice ? cleanText : null,
      };
      setMessages((prev) => [...prev, userMsg]);
    }
    if (!textToSend) setInputText('');

    try {
      const res = await apiRequest<{
        conversation_id: string | null;
        reply: string;
        recommended_listings: LandListing[];
        language?: string;
        used_fallback?: boolean;
        fallback_notice?: string | null;
      }>('/api/ai/chat', {
        method: 'POST',
        body: JSON.stringify({
          message: cleanText,
          language,
          conversation_id: conversationId,
          is_voice: isVoice,
          voice_transcript: isVoice ? cleanText : null,
          history: historyPayload,
        }),
      });

      setWasVoiceInput(false);
      if (res.conversation_id) setConversationId(res.conversation_id);

      const assistantMsg: AIMessage = {
        role: 'assistant',
        content: res.reply,
        recommended_listings: res.recommended_listings || [],
        used_fallback: Boolean(res.used_fallback),
        fallback_notice: res.fallback_notice || undefined,
      };
      setMessages((prev) => [...prev, assistantMsg]);

      if (autoSpeak) {
        speakText(res.reply, res.language || language);
      }

      if (userId) {
        apiRequest<{ conversations: AIConversation[] }>('/api/ai/conversations')
          .then((c) => setConversations(c.conversations || []))
          .catch(() => {});
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Unable to reach Bhoomi AI Guru right now. Please try again.'
      );
      setLastFailedText(cleanText);
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage();
  };

  const liveStatusText = listening
    ? t('ai.listeningStatus')
    : sending
    ? t('ai.thinking')
    : isSpeaking
    ? t('ai.speaking')
    : t('ai.online');

  const renderSuggestedChips = (compact = false) => (
    <div className={compact ? 'flex flex-wrap gap-1.5' : 'flex flex-wrap gap-2'}>
      {SUGGESTED_QUESTIONS.map((q) => (
        <button
          key={q}
          type="button"
          disabled={sending}
          onClick={() => sendMessage(q, { fromSuggestion: true })}
          className={`text-left border border-green-200 bg-green-50/70 hover:bg-[#16A34A] hover:text-white hover:border-[#16A34A] text-[#15803D] font-medium transition-colors cursor-pointer disabled:opacity-50 ${
            compact ? 'text-[11px] px-2.5 py-1 rounded-lg' : 'text-xs px-3 py-1.5 rounded-lg'
          }`}
        >
          {q}
        </button>
      ))}
    </div>
  );

  return (
    <>
      {/* Circular Green Floating Robot Trigger */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={t('ai.name')}
          className="fixed bottom-5 right-5 z-50 w-14 h-14 rounded-full bg-[#16A34A] hover:bg-[#15803D] text-white shadow-xl flex items-center justify-center transition-transform hover:scale-105 cursor-pointer"
        >
          <Bot className="w-7 h-7 text-white" />
        </button>
      )}

      {/* Responsive AI Assistant Drawer */}
      {open && (
        <div className="fixed inset-0 sm:inset-auto sm:bottom-4 sm:right-4 z-50 w-full sm:w-[430px] h-full sm:h-[min(660px,calc(100vh-5rem))] bg-white sm:border sm:border-gray-200 sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden">
          {/* Green Header */}
          <div className="bg-[#16A34A] text-white px-4 py-3.5 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center shrink-0">
                <Bot className="w-5 h-5 text-white" />
              </div>
              <div className="min-w-0">
                <h2 className="font-bold text-sm truncate">{t('ai.name')}</h2>
                <p className="text-[11px] text-white/90 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-green-200 inline-block" />
                  <span>{liveStatusText}</span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {userId && (
                <button
                  type="button"
                  onClick={() => setShowHistory((v) => !v)}
                  title={t('ai.historyToggle')}
                  className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer"
                >
                  <History className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  stopAudioPlayback();
                  if (listening) stopVoiceRecording();
                  setConversationId(null);
                  setMessages([]);
                  setErrorMsg('');
                  setLastFailedText(null);
                  setShowHistory(false);
                }}
                title={t('ai.newChat')}
                className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  stopAudioPlayback();
                  if (listening) stopVoiceRecording();
                  setOpen(false);
                }}
                aria-label={t('common.close')}
                className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Voice Auto-Play Bar & Quick Questions Toggle */}
          <div className="bg-green-50 border-b border-green-100 px-4 py-2 flex items-center justify-between gap-2 text-xs text-[#111827] shrink-0">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={autoSpeak}
                onChange={(e) => setAutoSpeak(e.target.checked)}
                className="accent-[#16A34A]"
              />
              <span>{t('ai.autoSpeak')}</span>
            </label>

            <div className="flex items-center gap-2">
              {messages.length > 0 && !showHistory && (
                <button
                  type="button"
                  onClick={() => setShowSuggestions((v) => !v)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded bg-white border border-green-200 text-[#15803D] font-semibold hover:bg-green-100 cursor-pointer"
                >
                  <Sparkles className="w-3 h-3" />
                  <span>{t('ai.suggestionsToggle', 'Ideas')}</span>
                </button>
              )}
              {isSpeaking && (
                <button
                  type="button"
                  onClick={stopAudioPlayback}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-red-600 text-white font-semibold cursor-pointer"
                >
                  <Square className="w-3 h-3" />
                  <span>{t('ai.stopAudio')}</span>
                </button>
              )}
            </div>
          </div>

          {/* Compact Toggleable Suggested Questions */}
          {showSuggestions && messages.length > 0 && !showHistory && (
            <div className="bg-white border-b border-gray-200 px-3 py-2.5 shrink-0">
              {renderSuggestedChips(true)}
            </div>
          )}

          {/* Conversation History View */}
          {showHistory ? (
            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {conversations.length === 0 ? (
                <p className="text-sm text-[#6B7280] text-center py-8">{t('history.empty')}</p>
              ) : (
                conversations.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => loadConversation(c.id)}
                    className="w-full text-left p-3 rounded-xl border border-gray-200 hover:border-[#16A34A] cursor-pointer"
                  >
                    <p className="text-sm font-semibold text-[#111827] truncate">{c.title}</p>
                    <p className="text-xs text-[#6B7280] tabular-nums">
                      {new Date(c.updated_at).toLocaleString()}
                    </p>
                  </button>
                ))
              )}
            </div>
          ) : (
            /* Chat Messages */
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-white">
              {messages.length === 0 && (
                <div className="space-y-3">
                  <div className="bg-[#F3F4F6] text-[#111827] rounded-2xl p-4 text-sm leading-relaxed">
                    {t('ai.welcome')}
                  </div>
                  <div className="space-y-2">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">
                      {t('ai.suggestedTitle', 'Try asking')}
                    </p>
                    {renderSuggestedChips(false)}
                  </div>
                </div>
              )}

              {messages.map((msg, idx) => (
                <div
                  key={msg.id || idx}
                  className={`flex flex-col ${
                    msg.role === 'user' ? 'items-end' : 'items-start'
                  } space-y-1.5`}
                >
                  {msg.role === 'assistant' && msg.used_fallback && msg.fallback_notice && (
                    <div className="max-w-[92%] flex items-start gap-1.5 bg-amber-50 border border-amber-200 text-amber-900 rounded-lg px-2.5 py-1.5 text-[11px] leading-snug">
                      <AlertTriangle className="w-3.5 h-3.5 text-[#F59E0B] shrink-0 mt-0.5" />
                      <span>{msg.fallback_notice}</span>
                    </div>
                  )}

                  <div
                    className={`max-w-[90%] rounded-2xl px-4 py-2.5 text-sm whitespace-pre-wrap leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-[#16A34A] text-white'
                        : 'bg-[#F3F4F6] text-[#111827]'
                    }`}
                  >
                    {msg.content}
                  </div>

                  {msg.role === 'assistant' && (
                    <button
                      type="button"
                      onClick={() => speakText(msg.content)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#16A34A] hover:underline cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>{t('ai.speak')}</span>
                    </button>
                  )}

                  {msg.recommended_listings && msg.recommended_listings.length > 0 && (
                    <div className="w-full space-y-2.5 pt-1">
                      {msg.recommended_listings.map((land) => {
                        const thumb =
                          land.image_url ||
                          land.land_media?.find((m) => m.media_type === 'image')?.public_url ||
                          null;
                        const priceInfo = formatMonthlyPriceDisplay(
                          land.rental_price,
                          land.payment_frequency,
                          t(`frequencies.${land.payment_frequency}`, land.payment_frequency),
                          t('frequencies.monthly', 'month').toLowerCase()
                        );
                        const acresLabel = formatAcresValue(land.land_area, land.area_unit);
                        const hasBore = listingHasBorewell(land);
                        const isRented = land.status === 'rented';

                        return (
                          <div
                            key={land.id}
                            className="w-full bg-white border border-gray-200 hover:border-[#16A34A] rounded-xl overflow-hidden shadow-xs transition-colors"
                          >
                            {thumb ? (
                              <img
                                src={thumb}
                                alt={land.title}
                                className="w-full h-28 object-cover bg-gray-100"
                              />
                            ) : (
                              <div className="w-full h-20 bg-green-50 flex items-center justify-center">
                                <Sprout className="w-7 h-7 text-[#16A34A]" />
                              </div>
                            )}

                            <div className="p-3 space-y-2">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span
                                  className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                    land.land_type === 'commercial'
                                      ? 'bg-blue-50 text-[#2563EB]'
                                      : 'bg-green-50 text-[#15803D]'
                                  }`}
                                >
                                  {land.land_type === 'commercial'
                                    ? t('common.commercial', 'Commercial')
                                    : t('common.agricultural', 'Agricultural')}
                                </span>
                                <span
                                  className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                    isRented
                                      ? 'bg-gray-200 text-[#4B5563]'
                                      : 'bg-emerald-50 text-emerald-800'
                                  }`}
                                >
                                  {isRented
                                    ? t('owner.statusRented', 'Rented')
                                    : t('owner.statusAvailable', 'Available')}
                                </span>
                                {land.is_demo && (
                                  <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 text-[10px] font-bold">
                                    {t('common.demoListing', 'Demo Listing')}
                                  </span>
                                )}
                              </div>

                              <div>
                                <p className="font-bold text-sm text-[#111827] leading-snug">
                                  {land.title}
                                </p>
                                <p className="text-xs text-[#6B7280] flex items-center gap-1 mt-0.5">
                                  <MapPin className="w-3 h-3 text-[#16A34A] shrink-0" />
                                  <span className="truncate">
                                    {[land.city_village, land.district_name, land.state_name]
                                      .filter(Boolean)
                                      .join(', ')}
                                  </span>
                                </p>
                              </div>

                              <div className="flex items-baseline justify-between gap-2 text-xs tabular-nums">
                                <div>
                                  <span className="font-extrabold text-sm text-[#16A34A]">
                                    {priceInfo.primary}
                                  </span>{' '}
                                  <span className="text-[#6B7280]">{priceInfo.primarySuffix}</span>
                                </div>
                                <span className="font-semibold text-[#111827]">{acresLabel}</span>
                              </div>

                              <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#4B5563]">
                                {land.rental_duration && (
                                  <span className="inline-flex items-center gap-1">
                                    <Calendar className="w-3 h-3 text-[#6B7280]" />
                                    {land.rental_duration}
                                  </span>
                                )}
                                {(hasBore || land.water_availability) && (
                                  <span className="inline-flex items-center gap-1 text-[#2563EB]">
                                    <Droplets className="w-3 h-3" />
                                    {hasBore ? 'Borewell' : t('common.water', 'Water')}
                                  </span>
                                )}
                                {land.electricity_availability && (
                                  <span className="inline-flex items-center gap-1 text-[#F59E0B]">
                                    <Zap className="w-3 h-3" />
                                    {t('common.electricity', 'Electricity')}
                                  </span>
                                )}
                              </div>

                              <button
                                type="button"
                                onClick={() => {
                                  stopAudioPlayback();
                                  setOpen(false);
                                  onViewLand(land.id);
                                }}
                                className="w-full py-2 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-semibold cursor-pointer"
                              >
                                {t('home.viewDetails', 'View Details')}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              ))}

              {sending && (
                <div className="bg-[#F3F4F6] text-[#6B7280] rounded-2xl px-4 py-2.5 text-sm w-fit">
                  {t('ai.thinking')}
                </div>
              )}

              {errorMsg && (
                <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-xs text-red-800 space-y-2">
                  <p>{errorMsg}</p>
                  {lastFailedText && (
                    <button
                      type="button"
                      onClick={() => sendMessage(lastFailedText, { isRetry: true })}
                      className="inline-flex items-center gap-1 px-3 py-1 rounded bg-red-700 text-white font-semibold cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>{t('common.retry')}</span>
                    </button>
                  )}
                </div>
              )}

              <div ref={endRef} />
            </div>
          )}

          {/* Input & Voice Controls */}
          <form
            onSubmit={handleSubmit}
            className="p-3 bg-white border-t border-gray-200 space-y-2 shrink-0"
          >
            {listening && (
              <div className="text-xs font-semibold text-[#F59E0B] bg-amber-50 border border-amber-200 rounded-lg px-3 py-1.5 flex items-center justify-between">
                <span>{t('ai.listening')}</span>
                <button
                  type="button"
                  onClick={stopVoiceRecording}
                  className="underline cursor-pointer"
                >
                  {t('ai.stopMic')}
                </button>
              </div>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={listening ? stopVoiceRecording : startVoiceRecording}
                title={
                  !speechSupported
                    ? t('ai.micUnsupported')
                    : listening
                    ? t('ai.stopMic')
                    : t('ai.startMic')
                }
                aria-label={listening ? t('ai.stopMic') : t('ai.startMic')}
                className={`p-2.5 rounded-xl border shrink-0 cursor-pointer ${
                  listening
                    ? 'bg-red-600 border-red-600 text-white'
                    : speechSupported
                    ? 'bg-gray-100 border-gray-300 text-[#4B5563] hover:bg-gray-200'
                    : 'bg-gray-50 border-gray-200 text-gray-400'
                }`}
              >
                {listening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
              </button>

              <input
                type="text"
                value={inputText}
                onChange={(e) => {
                  setInputText(e.target.value);
                  if (wasVoiceInput && e.target.value.trim() === '') setWasVoiceInput(false);
                }}
                placeholder={t('ai.placeholder')}
                className="flex-1 h-11 px-3 rounded-xl border border-gray-300 text-sm bg-white"
              />

              <button
                type="submit"
                disabled={sending || !inputText.trim()}
                aria-label={t('ai.send')}
                className="p-2.5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white disabled:opacity-40 shrink-0 cursor-pointer"
              >
                <Send className="w-5 h-5" />
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
