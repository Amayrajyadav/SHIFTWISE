import React, { useState, useEffect, useRef } from 'react';
import {
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  X,
  Edit2,
  Save,
  RotateCcw,
  Globe,
  Search,
  MessageSquare,
  MapPin,
  Package,
  Send,
  History,
  FileText
} from 'lucide-react';
import { SpeechManager, isSpeechRecognitionSupported } from '../../services/speech';
import type {
  VoiceAnalyzeResponse,
  VoiceConfirmRequest,
  VoiceQueryResponse,
  SupportedLanguage,
  Category,
  Priority,
  OperationalEntry,
  ConversationalTurn
} from '../../types';
import { Badge } from '../Badge';

interface VoiceAssistantViewProps {
  onAnalyzeVoice: (data: {
    transcript: string;
    shift_type: string;
    logged_by: string;
    language: string;
  }) => Promise<VoiceAnalyzeResponse>;
  onConfirmVoice: (data: VoiceConfirmRequest) => Promise<OperationalEntry>;
  onQueryVoice: (data: {
    query: string;
    current_shift: string;
    language: string;
  }) => Promise<VoiceQueryResponse>;
  onOpenResolve: (entry: OperationalEntry) => void;
  activeShift: string;
  entries?: OperationalEntry[];
}

export const VoiceAssistantView: React.FC<VoiceAssistantViewProps> = ({
  onAnalyzeVoice,
  onConfirmVoice,
  onQueryVoice,
  onOpenResolve,
  activeShift,
  entries = [],
}) => {
  // Mode selection: 'record' (Milestone 2 capture) or 'ask' (Milestone 3 conversational retrieval)
  const [mode, setMode] = useState<'record' | 'ask'>('ask');

  // Common Speech & Input State
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [language, setLanguage] = useState<SupportedLanguage>('en-IN');
  const [loggedBy, setLoggedBy] = useState('Staff Lead');
  const [audioFeedback, setAudioFeedback] = useState(true);
  const [lastSpokenText, setLastSpokenText] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Milestone 2 Record Workflow State: 'input' -> 'preview' -> 'saved'
  const [stage, setStage] = useState<'input' | 'preview' | 'saved'>('input');
  const [analyzing, setAnalyzing] = useState(false);
  const [confirming, setConfirming] = useState(false);

  // Stage A Preview / Editable Fields
  const [preview, setPreview] = useState<VoiceAnalyzeResponse | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editCategory, setEditCategory] = useState<Category>('general');
  const [editPriority, setEditPriority] = useState<Priority>('medium');
  const [editLocation, setEditLocation] = useState('');
  const [editAffectedItem, setEditAffectedItem] = useState('');
  const [editQuantity, setEditQuantity] = useState('');
  const [editReason, setEditReason] = useState('');
  const [editResponsiblePerson, setEditResponsiblePerson] = useState('');
  const [savedRecord, setSavedRecord] = useState<OperationalEntry | null>(null);

  // Milestone 3 Conversational Query State
  const [queryText, setQueryText] = useState('');
  const [querying, setQuerying] = useState(false);
  const [currentAnswer, setCurrentAnswer] = useState<VoiceQueryResponse | null>(null);
  const [history, setHistory] = useState<ConversationalTurn[]>([]);

  const speechSupported = isSpeechRecognitionSupported();
  const speechManagerRef = useRef<SpeechManager | null>(null);

  useEffect(() => {
    speechManagerRef.current = new SpeechManager(
      (interim) => {
        if (mode === 'record') {
          setTranscript(interim);
        } else {
          setQueryText(interim);
        }
      },
      (finalText) => {
        if (mode === 'record') {
          setTranscript((prev) => (prev ? `${prev} ${finalText}` : finalText));
        } else {
          setQueryText((prev) => (prev ? `${prev} ${finalText}` : finalText));
        }
      },
      (err) => {
        setError(err);
      },
      (listening) => {
        setIsListening(listening);
      },
      language
    );

    return () => {
      speechManagerRef.current?.stop();
    };
  }, [mode, language]);

  const handleLanguageChange = (newLang: SupportedLanguage) => {
    setLanguage(newLang);
    speechManagerRef.current?.setLanguage(newLang);
  };

  const toggleListening = () => {
    setError(null);
    if (isListening) {
      speechManagerRef.current?.stop();
    } else {
      const started = speechManagerRef.current?.start();
      if (!started && !speechSupported) {
        setError('Microphone speech recognition is not supported in this browser. Please use the text input below.');
      }
    }
  };

  // --- RECORD WORKFLOW (Milestone 2) ---
  const handleAnalyze = async (rawText: string) => {
    const text = rawText.trim();
    if (!text) {
      setError('Please speak or enter an operational update before analyzing.');
      return;
    }

    try {
      setAnalyzing(true);
      setError(null);
      speechManagerRef.current?.stop();

      const response = await onAnalyzeVoice({
        transcript: text,
        shift_type: activeShift,
        logged_by: loggedBy || 'Staff Lead',
        language,
      });

      setPreview(response);
      setEditTitle(response.parsed_title);
      setEditCategory(response.category);
      setEditPriority(response.priority);
      setEditLocation(response.location || '');
      setEditAffectedItem(response.affected_item || '');
      setEditQuantity(response.quantity || '');
      setEditReason(response.reason || '');
      setEditResponsiblePerson(response.responsible_person || '');
      setStage('preview');

      const feedback = `Extracted: ${response.parsed_title}. Category ${response.category}, priority ${response.priority}. Please review and confirm.`;
      setLastSpokenText(feedback);
      if (audioFeedback) {
        SpeechManager.speak(feedback, language);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Analysis failed. Check backend connection.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleConfirm = async () => {
    if (!preview) return;
    if (!editTitle.trim()) {
      setError('Operational issue title cannot be empty.');
      return;
    }

    try {
      setConfirming(true);
      setError(null);

      const record = await onConfirmVoice({
        title: editTitle.trim(),
        transcript: preview.original_transcript,
        category: editCategory,
        priority: editPriority,
        location: editLocation.trim() || null,
        affected_item: editAffectedItem.trim() || null,
        quantity: editQuantity.trim() || null,
        reason: editReason.trim() || null,
        responsible_person: editResponsiblePerson.trim() || null,
        shift_type: activeShift,
        logged_by: loggedBy || 'Staff Lead',
      });

      setSavedRecord(record);
      setStage('saved');

      const successFeedback = `Confirmed and saved to operational memory: ${record.title}.`;
      setLastSpokenText(successFeedback);
      if (audioFeedback) {
        SpeechManager.speak(successFeedback, language);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save operational record.');
    } finally {
      setConfirming(false);
    }
  };

  // --- RETRIEVAL QUERY WORKFLOW (Milestone 3) ---
  const handleQuerySubmit = async (rawQuery: string) => {
    const q = rawQuery.trim();
    if (!q) {
      setError('Please speak or type an operational question.');
      return;
    }

    try {
      setQuerying(true);
      setError(null);
      speechManagerRef.current?.stop();

      const response = await onQueryVoice({
        query: q,
        current_shift: activeShift,
        language,
      });

      setCurrentAnswer(response);

      const turn: ConversationalTurn = {
        id: Math.random().toString(36).substring(2, 9),
        query: q,
        answer: response.answer,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        records: response.matching_records,
        intent: response.extracted_intent
      };
      setHistory((prev) => [turn, ...prev]);

      setLastSpokenText(response.answer);
      if (audioFeedback) {
        SpeechManager.speak(response.answer, language);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Retrieval query failed.');
    } finally {
      setQuerying(false);
    }
  };

  const handleRepeatSpeech = () => {
    if (lastSpokenText) {
      SpeechManager.speak(lastSpokenText, language);
    }
  };

  const quickQuestions = [
    "What is pending from the previous shift?",
    "What is still pending in the kitchen?",
    "Is Table 4's order ready?",
    "Did the chicken delivery arrive?",
    "Who reported the freezer problem?",
    "What maintenance problems are unresolved?"
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-6 sm:space-y-8 pb-12">
      {/* Top Header & Mode Toggle Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-2xl sm:text-[30px] font-semibold tracking-tight text-text-primary">
              Voice Assistant
            </h2>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-[6px] bg-teal-50 text-primary border border-teal-200">
              Interactive Voice AI
            </span>
          </div>
          <p className="text-sm text-text-secondary">
            Ask questions about previous shifts or record new operational updates through natural voice.
          </p>
        </div>

        {/* Global Controls: Language & Audio */}
        <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
          {/* Language Selector */}
          <div className="flex items-center gap-1.5 min-h-[44px] px-3 rounded-[8px] bg-surface border border-border text-[13px]">
            <Globe className="w-4 h-4 text-text-secondary shrink-0" />
            <select
              value={language}
              onChange={(e) => handleLanguageChange(e.target.value as SupportedLanguage)}
              aria-label="Select speech language"
              className="bg-transparent text-text-primary text-[13px] font-medium focus:outline-none cursor-pointer"
            >
              <option value="en-IN">English (India)</option>
              <option value="hi-IN">Hindi (हिन्दी)</option>
              <option value="te-IN">Telugu (తెలుగు)</option>
            </select>
          </div>

          {/* Voice Audio Feedback Toggle */}
          <button
            onClick={() => setAudioFeedback(!audioFeedback)}
            className={`flex items-center gap-1.5 min-h-[44px] px-3 rounded-[8px] border text-[13px] font-medium transition-colors cursor-pointer ${
              audioFeedback
                ? 'bg-teal-50 border-teal-200 text-primary'
                : 'bg-surface border-border text-text-secondary'
            }`}
            title="Toggle spoken voice confirmation"
          >
            {audioFeedback ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            <span className="hidden sm:inline">{audioFeedback ? 'Spoken Feedback' : 'Muted'}</span>
          </button>

          {/* Replay Spoken Audio */}
          {lastSpokenText && (
            <button
              onClick={handleRepeatSpeech}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-[8px] bg-surface border border-border text-text-secondary hover:text-text-primary hover:bg-gray-50 transition-colors cursor-pointer"
              title="Repeat last spoken feedback"
              aria-label="Repeat last spoken feedback"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Mode Switcher Tabs */}
      <div className="flex flex-col sm:flex-row rounded-[12px] bg-surface p-1.5 border border-border gap-1.5 shadow-xs">
        <button
          onClick={() => {
            setMode('ask');
            setError(null);
          }}
          className={`flex-1 min-h-[44px] py-2.5 px-4 rounded-[8px] text-[14px] font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer ${
            mode === 'ask'
              ? 'bg-primary text-white shadow-xs'
              : 'text-text-secondary hover:text-text-primary hover:bg-gray-50'
          }`}
        >
          <Search className="w-4 h-4 shrink-0" />
          <span>Ask Operational Memory (Q&amp;A Retrieval)</span>
        </button>

        <button
          onClick={() => {
            setMode('record');
            setError(null);
          }}
          className={`flex-1 min-h-[44px] py-2.5 px-4 rounded-[8px] text-[14px] font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer ${
            mode === 'record'
              ? 'bg-primary text-white shadow-xs'
              : 'text-text-secondary hover:text-text-primary hover:bg-gray-50'
          }`}
        >
          <Edit2 className="w-4 h-4 shrink-0" />
          <span>Record New Shift Note (Two-Stage)</span>
        </button>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="p-4 rounded-[8px] bg-red-50 border border-red-200 text-[13px] text-error flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 text-error" />
            <span className="font-medium">{error}</span>
          </div>
          <button
            onClick={() => setError(null)}
            aria-label="Dismiss error"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-[6px] text-error hover:bg-red-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODE 1: ASK OPERATIONAL MEMORY (Milestone 3 Conversational Retrieval)     */}
      {/* ========================================================================= */}
      {mode === 'ask' && (
        <div className="space-y-6">
          {/* Main Hero Microphone Console for Queries */}
          <div className="sw-card p-8 sm:p-10 flex flex-col items-center justify-center text-center space-y-5">
            <div className="relative">
              {isListening && (
                <>
                  <div className="absolute inset-0 rounded-full bg-error/25 animate-ping"></div>
                  <div className="absolute -inset-3 rounded-full bg-error/15 animate-pulse"></div>
                </>
              )}

              <button
                onClick={toggleListening}
                disabled={querying}
                aria-label={isListening ? 'Stop listening' : 'Ask Memory'}
                className={`relative w-28 h-28 rounded-full flex flex-col items-center justify-center transition-all duration-200 cursor-pointer shadow-md ${
                  isListening
                    ? 'bg-error hover:bg-red-700 text-white scale-105'
                    : 'bg-primary hover:bg-primary-hover text-white active:scale-95'
                }`}
              >
                {isListening ? (
                  <>
                    <MicOff className="w-9 h-9" />
                    <span className="text-[11px] font-semibold uppercase tracking-wider mt-1.5">Stop</span>
                  </>
                ) : (
                  <>
                    <Mic className="w-9 h-9" />
                    <span className="text-[11px] font-semibold uppercase tracking-wider mt-1.5">Ask Memory</span>
                  </>
                )}
              </button>
            </div>

            <div className="space-y-1">
              <p className="text-base font-semibold text-text-primary">
                {querying
                  ? 'Searching operational memory...'
                  : isListening
                  ? 'Listening to operational question...'
                  : 'Tap the microphone to ask a question'}
              </p>
              <p className="text-[13px] text-text-secondary">
                Ask about pending shift handovers, tables, deliveries, equipment repairs, or reporter notes.
              </p>
            </div>
          </div>

          {/* Editable Question Input Box */}
          <div className="sw-card p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5 text-primary" />
                <span>Operational Question</span>
              </span>
              <span className="text-xs text-text-secondary">Shift: {activeShift}</span>
            </div>

            <textarea
              rows={2}
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              placeholder="e.g. What is pending from the previous shift? Did the chicken delivery arrive? Is Table 4 ready?"
              className="sw-input min-h-[76px]"
            />

            <div className="flex items-center justify-between gap-3 pt-1">
              {queryText && (
                <button
                  onClick={() => setQueryText('')}
                  className="min-h-[44px] px-3 text-[13px] font-medium text-text-secondary hover:text-text-primary cursor-pointer"
                >
                  Clear
                </button>
              )}
              <button
                onClick={() => handleQuerySubmit(queryText)}
                disabled={querying || !queryText.trim()}
                className="sw-btn-primary ml-auto"
              >
                <Send className="w-4 h-4" />
                <span>{querying ? 'Searching Memory...' : 'Ask SHIFTWISE'}</span>
              </button>
            </div>
          </div>

          {/* Quick Example Questions */}
          <div className="sw-card p-4 sm:p-5 space-y-3">
            <h4 className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
              Example Restaurant Operational Inquiries (Click to Ask)
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {quickQuestions.map((q, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    setQueryText(q);
                    handleQuerySubmit(q);
                  }}
                  className="text-left min-h-[44px] px-3.5 py-2.5 rounded-[8px] bg-background hover:bg-gray-100 border border-border text-[13px] text-text-primary transition-colors cursor-pointer flex items-center gap-2.5"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0"></span>
                  <span className="truncate">"{q}"</span>
                </button>
              ))}
            </div>
          </div>

          {/* CURRENT CONVERSATIONAL RESPONSE CARD */}
          {currentAnswer && (
            <div className="sw-card p-5 sm:p-6 border-l-4 border-l-primary space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-success"></span>
                  <span className="text-xs font-semibold text-success uppercase tracking-wider">
                    Factual Answer from Operational Memory
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleRepeatSpeech}
                    className="sw-btn-outline !min-h-[44px] !px-3 !text-[13px]"
                  >
                    <Volume2 className="w-4 h-4 text-primary" />
                    <span>Listen</span>
                  </button>
                  <span className="text-xs text-text-secondary font-mono">
                    {currentAnswer.total_matches} source {currentAnswer.total_matches === 1 ? 'record' : 'records'}
                  </span>
                </div>
              </div>

              {/* Conversational Answer Typography */}
              <div className="p-4 rounded-[8px] bg-background border border-border">
                <p className="text-base sm:text-lg font-medium text-text-primary leading-relaxed">
                  {currentAnswer.answer}
                </p>
              </div>

              {/* SOURCE ATTRIBUTION: Supporting Operational Records */}
              <div className="space-y-3 pt-1">
                <h4 className="text-xs font-semibold text-text-secondary uppercase tracking-wider flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-primary" />
                  <span>Supporting Source Records ({currentAnswer.matching_records.length})</span>
                </h4>

                {currentAnswer.matching_records.length === 0 ? (
                  <p className="text-[13px] text-text-secondary italic p-3.5 rounded-[8px] bg-background border border-border">
                    No verified records were found in database matching this criteria.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {currentAnswer.matching_records.map((rawRecord) => {
                      const record = entries.find((e) => e.id === rawRecord.id) || rawRecord;
                      return (
                        <div
                          key={record.id}
                          className="p-4 rounded-[8px] bg-background border border-border space-y-2.5 text-[13px]"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <div className="flex items-center gap-2 flex-wrap">
                              <Badge type="status" value={record.status} />
                              <Badge type="priority" value={record.priority} />
                              <Badge type="category" value={record.category} />
                              <span className="font-mono text-text-secondary text-xs">#{record.id}</span>
                              <span className="font-semibold text-text-primary text-sm">{record.title}</span>
                            </div>

                            {record.status !== 'resolved' && (
                              <button
                                onClick={() => onOpenResolve(record)}
                                className="sw-btn-outline !min-h-[44px] !px-3.5 !text-[13px] self-start sm:self-auto hover:!border-success hover:!text-success"
                              >
                                Resolve
                              </button>
                            )}
                          </div>

                          {/* Preserved Verbatim Transcript */}
                          <div className="p-2.5 rounded-[6px] bg-surface border border-border text-text-primary italic font-mono text-xs">
                            "{record.transcript}"
                          </div>

                          {/* Metadata chips */}
                          <div className="flex flex-wrap items-center gap-3 text-xs text-text-secondary pt-0.5">
                            {record.location && (
                              <span className="flex items-center gap-1 text-text-primary">
                                <MapPin className="w-3.5 h-3.5 text-primary" />
                                <span>{record.location}</span>
                              </span>
                            )}
                            {record.affected_item && (
                              <span className="flex items-center gap-1 text-text-primary">
                                <Package className="w-3.5 h-3.5 text-secondary" />
                                <span>{record.affected_item}</span>
                              </span>
                            )}
                            <span>
                              Shift: <strong className="text-text-primary">{record.shift_type}</strong>
                            </span>
                            <span>•</span>
                            <span>
                              Logged by: <strong className="text-text-primary">{record.logged_by}</strong>
                            </span>
                            <span>•</span>
                            <span>
                              {new Date(record.created_at).toLocaleString([], {
                                month: 'short',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </span>
                          </div>

                          {record.status === 'resolved' && record.resolution_notes && (
                            <div className="p-2.5 rounded-[6px] bg-green-50 border border-green-200 text-success text-xs">
                              <strong>Resolved by {record.resolved_by}:</strong> {record.resolution_notes}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Conversation History Area */}
          {history.length > 1 && (
            <div className="sw-card p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-xs font-semibold text-text-secondary uppercase tracking-wider flex items-center gap-1.5">
                  <History className="w-4 h-4 text-text-secondary" />
                  <span>Previous Conversational Inquiries (This Session)</span>
                </h4>
                <button
                  onClick={() => setHistory([])}
                  className="min-h-[44px] px-2 text-xs font-medium text-text-secondary hover:text-text-primary cursor-pointer"
                >
                  Clear history
                </button>
              </div>

              <div className="space-y-3">
                {history.slice(1, 5).map((turn) => (
                  <div key={turn.id} className="p-3.5 rounded-[8px] bg-background border border-border space-y-1.5 text-[13px]">
                    <div className="flex items-center justify-between text-text-secondary text-xs">
                      <span className="font-semibold text-primary">Q: "{turn.query}"</span>
                      <span>{turn.timestamp}</span>
                    </div>
                    <p className="text-text-primary">{turn.answer}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODE 2: RECORD OPERATIONAL UPDATE (Milestone 2 Two-Stage Capture)         */}
      {/* ========================================================================= */}
      {mode === 'record' && (
        <div className="space-y-6">
          {stage === 'input' && (
            <div className="space-y-6">
              {/* Record Microphone Console */}
              <div className="sw-card p-8 sm:p-10 flex flex-col items-center justify-center text-center space-y-5">
                <div className="relative">
                  {isListening && (
                    <>
                      <div className="absolute inset-0 rounded-full bg-error/25 animate-ping"></div>
                      <div className="absolute -inset-3 rounded-full bg-error/15 animate-pulse"></div>
                    </>
                  )}

                  <button
                    onClick={toggleListening}
                    disabled={analyzing}
                    aria-label={isListening ? 'Stop recording' : 'Start speaking'}
                    className={`relative w-28 h-28 rounded-full flex flex-col items-center justify-center transition-all duration-200 cursor-pointer shadow-md ${
                      isListening
                        ? 'bg-error hover:bg-red-700 text-white scale-105'
                        : 'bg-primary hover:bg-primary-hover text-white active:scale-95'
                    }`}
                  >
                    {isListening ? (
                      <>
                        <MicOff className="w-9 h-9" />
                        <span className="text-[11px] font-semibold uppercase tracking-wider mt-1.5">Stop</span>
                      </>
                    ) : (
                      <>
                        <Mic className="w-9 h-9" />
                        <span className="text-[11px] font-semibold uppercase tracking-wider mt-1.5">Speak</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="space-y-1">
                  <p className="text-base font-semibold text-text-primary">
                    {analyzing
                      ? 'Analyzing operational note...'
                      : isListening
                      ? 'Listening to operational update...'
                      : 'Tap the microphone to speak'}
                  </p>
                  <p className="text-[13px] text-text-secondary">
                    {isListening
                      ? `Active language: ${language}. Speak naturally about any restaurant issue.`
                      : 'Or type directly in the editable transcript box below.'}
                  </p>
                </div>
              </div>

              {/* Editable Live Transcript Area */}
              <div className="sw-card p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Edit2 className="w-4 h-4 text-primary" />
                    <h3 className="text-base font-semibold text-text-primary">
                      Editable Operational Transcript
                    </h3>
                  </div>
                  <span className="text-xs text-text-secondary">
                    {transcript.split(/\s+/).filter(Boolean).length} words
                  </span>
                </div>

                <textarea
                  rows={4}
                  value={transcript}
                  onChange={(e) => setTranscript(e.target.value)}
                  placeholder="Spoken words will appear here in real-time. You can also type or edit this text directly before analyzing."
                  className="sw-input min-h-[104px]"
                />

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                  <div className="flex items-center gap-2 w-full sm:w-auto">
                    <label className="text-[13px] font-medium text-text-secondary shrink-0">
                      Logged by:
                    </label>
                    <input
                      type="text"
                      value={loggedBy}
                      onChange={(e) => setLoggedBy(e.target.value)}
                      className="sw-input !w-auto flex-1 sm:w-48"
                    />
                  </div>

                  <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                    {transcript && (
                      <button
                        onClick={() => setTranscript('')}
                        className="sw-btn-outline"
                      >
                        Clear
                      </button>
                    )}
                    <button
                      onClick={() => handleAnalyze(transcript)}
                      disabled={analyzing || !transcript.trim()}
                      className="sw-btn-primary w-full sm:w-auto"
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>{analyzing ? 'Analyzing Speech...' : 'Analyze Operational Note'}</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {stage === 'preview' && preview && (
            <div className="space-y-6">
              <div className="p-4 rounded-[8px] bg-teal-50 border border-teal-200 text-[13px] text-primary flex items-center gap-2.5">
                <span className="w-2 h-2 rounded-full bg-primary shrink-0"></span>
                <span>
                  <strong>Stage B: Reviewing Extracted Operational Data</strong> — No record has been created in the database yet. Review, edit fields if needed, and explicitly confirm below.
                </span>
              </div>

              {preview.clarification_needed && preview.clarification_prompt && (
                <div className="p-4 rounded-[8px] bg-amber-50 border border-amber-300 text-[13px] text-text-primary flex items-start gap-3">
                  <HelpCircle className="w-5 h-5 shrink-0 text-warning mt-0.5" />
                  <div className="space-y-1">
                    <span className="font-semibold uppercase tracking-wider block text-xs text-text-primary">
                      Clarification Suggested
                    </span>
                    <p>{preview.clarification_prompt}</p>
                  </div>
                </div>
              )}

              <div className="sw-card p-5 sm:p-8 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-border">
                  <h3 className="text-lg font-semibold text-text-primary">
                    Confirm Operational Record
                  </h3>
                  <div className="flex items-center gap-2">
                    <Badge type="category" value={editCategory} />
                    <Badge type="priority" value={editPriority} />
                  </div>
                </div>

                <div className="p-4 rounded-[8px] bg-background border border-border space-y-1.5">
                  <span className="text-xs font-semibold uppercase tracking-wider text-primary block font-mono">
                    Original Verbatim Transcript (Preserved 100%)
                  </span>
                  <p className="text-[13px] sm:text-sm text-text-primary italic font-mono leading-relaxed">
                    "{preview.original_transcript}"
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2 space-y-1.5">
                    <label className="text-[13px] text-text-primary font-semibold block">
                      Operational Issue Headline *
                    </label>
                    <input
                      type="text"
                      required
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      className="sw-input"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[13px] text-text-primary font-semibold block">Category</label>
                    <select
                      value={editCategory}
                      onChange={(e) => setEditCategory(e.target.value as Category)}
                      className="sw-select w-full capitalize"
                    >
                      <option value="kitchen">Kitchen</option>
                      <option value="inventory">Inventory</option>
                      <option value="maintenance">Maintenance</option>
                      <option value="front_of_house">Front of House</option>
                      <option value="staff">Staff</option>
                      <option value="general">General</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[13px] text-text-primary font-semibold block">Priority Urgency</label>
                    <select
                      value={editPriority}
                      onChange={(e) => setEditPriority(e.target.value as Priority)}
                      className="sw-select w-full capitalize"
                    >
                      <option value="urgent">Urgent</option>
                      <option value="high">High</option>
                      <option value="medium">Medium</option>
                      <option value="low">Low</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[13px] text-text-primary font-semibold block">
                      Table Number or Location
                    </label>
                    <input
                      type="text"
                      value={editLocation}
                      onChange={(e) => setEditLocation(e.target.value)}
                      placeholder="e.g. Table 4, Prep Area (optional)"
                      className="sw-input"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[13px] text-text-primary font-semibold block">
                      Order / Affected Item
                    </label>
                    <input
                      type="text"
                      value={editAffectedItem}
                      onChange={(e) => setEditAffectedItem(e.target.value)}
                      placeholder="e.g. Freezer 2 Gasket, Packaging boxes (optional)"
                      className="sw-input"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[13px] text-text-primary font-semibold block">Quantity</label>
                    <input
                      type="text"
                      value={editQuantity}
                      onChange={(e) => setEditQuantity(e.target.value)}
                      placeholder="e.g. 15 boxes, 2 burner (optional)"
                      className="sw-input"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[13px] text-text-primary font-semibold block">
                      Reason / Issue Symptoms
                    </label>
                    <input
                      type="text"
                      value={editReason}
                      onChange={(e) => setEditReason(e.target.value)}
                      placeholder="e.g. Gasket loose, temperature rising (optional)"
                      className="sw-input"
                    />
                  </div>

                  <div className="space-y-1.5 sm:col-span-2">
                    <label className="text-[13px] text-text-primary font-semibold block">
                      Supplier or Responsible Person
                    </label>
                    <input
                      type="text"
                      value={editResponsiblePerson}
                      onChange={(e) => setEditResponsiblePerson(e.target.value)}
                      placeholder="e.g. Chef Manoj, Metro Packaging, Technician (optional)"
                      className="sw-input"
                    />
                  </div>
                </div>

                <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-3 pt-4 border-t border-border">
                  <button
                    type="button"
                    onClick={() => {
                      setPreview(null);
                      setStage('input');
                    }}
                    className="sw-btn-outline"
                  >
                    Cancel (Discard)
                  </button>

                  <button
                    type="button"
                    onClick={() => setStage('input')}
                    className="sw-btn-secondary"
                  >
                    <Edit2 className="w-4 h-4" />
                    <span>Edit Transcript</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleConfirm}
                    disabled={confirming || !editTitle.trim()}
                    className="sw-btn-primary"
                  >
                    <Save className="w-4 h-4" />
                    <span>{confirming ? 'Saving Record...' : 'Confirm & Save to Memory'}</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {stage === 'saved' && savedRecord && (
            <div className="sw-card p-6 sm:p-8 border-l-4 border-l-success space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-border">
                <div className="flex items-center gap-2 text-success font-semibold text-base sm:text-lg">
                  <CheckCircle2 className="w-5 h-5 shrink-0" />
                  <span>Operational Memory Successfully Saved</span>
                </div>
                <span className="text-xs font-mono text-text-secondary">Record #{savedRecord.id}</span>
              </div>

              <div className="space-y-4">
                <div>
                  <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider block">
                    Committed Issue
                  </span>
                  <p className="text-lg font-semibold text-text-primary mt-0.5">{savedRecord.title}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Badge type="category" value={savedRecord.category} />
                  <Badge type="priority" value={savedRecord.priority} />
                  {savedRecord.location && (
                    <span className="px-2.5 py-0.5 rounded-[6px] text-xs font-medium bg-background text-text-primary border border-border">
                      {savedRecord.location}
                    </span>
                  )}
                  {savedRecord.affected_item && (
                    <span className="px-2.5 py-0.5 rounded-[6px] text-xs font-medium bg-background text-text-primary border border-border">
                      {savedRecord.affected_item}
                    </span>
                  )}
                </div>

                <div className="p-4 rounded-[8px] bg-background border border-border space-y-1">
                  <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider block font-mono">
                    Preserved Raw Transcript
                  </span>
                  <p className="text-[13px] sm:text-sm text-text-primary italic font-mono leading-relaxed">
                    "{savedRecord.transcript}"
                  </p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-border">
                <button
                  onClick={handleRepeatSpeech}
                  className="sw-btn-outline"
                >
                  <Volume2 className="w-4 h-4 text-primary" />
                  <span>Repeat spoken confirmation</span>
                </button>

                <button
                  onClick={() => {
                    setTranscript('');
                    setPreview(null);
                    setSavedRecord(null);
                    setStage('input');
                  }}
                  className="sw-btn-primary"
                >
                  Record Another Operational Note
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
