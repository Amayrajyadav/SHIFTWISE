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
    <div className="max-w-4xl mx-auto space-y-8 pb-12">
      {/* Top Header & Mode Toggle Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pb-4 border-b border-zinc-800">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Voice Assistant
            </h2>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20">
              Interactive Voice AI
            </span>
          </div>
          <p className="text-xs text-zinc-400">
            Ask questions about previous shifts or record new operational updates through natural voice.
          </p>
        </div>

        {/* Global Controls: Language & Audio */}
        <div className="flex items-center gap-2.5 self-end sm:self-auto flex-wrap">
          {/* Language Selector */}
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs">
            <Globe className="w-3.5 h-3.5 text-zinc-400" />
            <select
              value={language}
              onChange={(e) => handleLanguageChange(e.target.value as SupportedLanguage)}
              className="bg-transparent text-zinc-200 text-xs font-medium focus:outline-none cursor-pointer"
            >
              <option value="en-IN" className="bg-zinc-900 text-zinc-200">English (India)</option>
              <option value="hi-IN" className="bg-zinc-900 text-zinc-200">Hindi (हिन्दी)</option>
              <option value="te-IN" className="bg-zinc-900 text-zinc-200">Telugu (తెలుగు)</option>
            </select>
          </div>

          {/* Voice Audio Feedback Toggle */}
          <button
            onClick={() => setAudioFeedback(!audioFeedback)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs transition-colors cursor-pointer ${
              audioFeedback
                ? 'bg-zinc-900 border-zinc-700 text-amber-400'
                : 'bg-zinc-950 border-zinc-800 text-zinc-500'
            }`}
            title="Toggle spoken voice confirmation"
          >
            {audioFeedback ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{audioFeedback ? 'Spoken Feedback' : 'Muted'}</span>
          </button>

          {/* Replay Spoken Audio */}
          {lastSpokenText && (
            <button
              onClick={handleRepeatSpeech}
              className="p-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-white transition-colors cursor-pointer"
              title="Repeat last spoken feedback"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Mode Switcher Tabs */}
      <div className="flex rounded-2xl bg-zinc-900/80 p-1.5 border border-zinc-800">
        <button
          onClick={() => {
            setMode('ask');
            setError(null);
          }}
          className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
            mode === 'ask'
              ? 'bg-amber-500 text-zinc-950 shadow-md shadow-amber-500/20'
              : 'text-zinc-400 hover:text-white'
          }`}
        >
          <Search className="w-4 h-4" />
          <span>Ask Operational Memory (Q&A Retrieval)</span>
        </button>

        <button
          onClick={() => {
            setMode('record');
            setError(null);
          }}
          className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
            mode === 'record'
              ? 'bg-amber-500 text-zinc-950 shadow-md shadow-amber-500/20'
              : 'text-zinc-400 hover:text-white'
          }`}
        >
          <Edit2 className="w-4 h-4" />
          <span>Record New Shift Note (Two-Stage)</span>
        </button>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-300 flex items-center justify-between gap-3 animate-in fade-in duration-200">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError(null)} className="text-zinc-500 hover:text-white">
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
          <div className="p-8 sm:p-10 rounded-3xl bg-gradient-to-b from-zinc-900 to-zinc-950 border border-zinc-800 shadow-2xl flex flex-col items-center justify-center text-center space-y-6 relative overflow-hidden">
            <div className="relative">
              {isListening && (
                <>
                  <div className="absolute inset-0 rounded-full bg-amber-500/30 animate-ping"></div>
                  <div className="absolute -inset-4 rounded-full bg-amber-500/15 animate-pulse"></div>
                </>
              )}

              <button
                onClick={toggleListening}
                disabled={querying}
                className={`relative w-28 h-28 rounded-full flex flex-col items-center justify-center transition-all duration-300 cursor-pointer shadow-2xl ${
                  isListening
                    ? 'bg-rose-500 hover:bg-rose-600 text-white shadow-rose-500/40 scale-105'
                    : 'bg-gradient-to-tr from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-zinc-950 shadow-amber-500/30 hover:scale-105 active:scale-95'
                }`}
              >
                {isListening ? (
                  <>
                    <MicOff className="w-10 h-10 animate-bounce" />
                    <span className="text-[10px] font-bold uppercase tracking-wider mt-1">Stop</span>
                  </>
                ) : (
                  <>
                    <Mic className="w-10 h-10" />
                    <span className="text-[10px] font-bold uppercase tracking-wider mt-1">Ask Memory</span>
                  </>
                )}
              </button>
            </div>

            <div className="space-y-1">
              <p className="text-base font-semibold text-zinc-100">
                {isListening ? 'Listening to operational question...' : 'Tap the microphone to ask a question'}
              </p>
              <p className="text-xs text-zinc-500">
                Ask about pending shift handovers, tables, deliveries, equipment repairs, or reporter notes.
              </p>
            </div>
          </div>

          {/* Editable Question Input Box */}
          <div className="p-5 rounded-3xl bg-zinc-900/60 border border-zinc-800 space-y-3 shadow-lg">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5 text-amber-400" />
                <span>Operational Question</span>
              </span>
              <span className="text-[11px] text-zinc-500">Shift: {activeShift}</span>
            </div>

            <div className="relative">
              <textarea
                rows={2}
                value={queryText}
                onChange={(e) => setQueryText(e.target.value)}
                placeholder="e.g. What is pending from the previous shift? Did the chicken delivery arrive? Is Table 4 ready?"
                className="w-full px-4 py-3 bg-zinc-950 border border-zinc-800 rounded-2xl text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 font-normal leading-relaxed transition-all"
              />
            </div>

            <div className="flex items-center justify-between pt-1">
              {queryText && (
                <button
                  onClick={() => setQueryText('')}
                  className="text-xs text-zinc-500 hover:text-white"
                >
                  Clear
                </button>
              )}
              <button
                onClick={() => handleQuerySubmit(queryText)}
                disabled={querying || !queryText.trim()}
                className="ml-auto px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold text-xs uppercase tracking-wider transition-all disabled:opacity-40 flex items-center gap-2 cursor-pointer shadow-md shadow-amber-500/20"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{querying ? 'Searching Memory...' : 'Ask SHIFTWISE'}</span>
              </button>
            </div>
          </div>

          {/* Quick Example Questions */}
          <div className="p-4 rounded-2xl bg-zinc-900/30 border border-zinc-800/60 space-y-2.5">
            <h4 className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">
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
                  className="text-left p-2.5 rounded-xl bg-zinc-950/70 hover:bg-zinc-900 border border-zinc-800/80 text-xs text-zinc-300 transition-colors cursor-pointer flex items-center gap-2"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0"></span>
                  <span className="truncate">"{q}"</span>
                </button>
              ))}
            </div>
          </div>

          {/* CURRENT CONVERSATIONAL RESPONSE CARD */}
          {currentAnswer && (
            <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-b from-zinc-900 to-zinc-950 border border-amber-500/30 shadow-2xl space-y-6 animate-in fade-in duration-300">
              <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></div>
                  <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider">
                    Factual Answer from Operational Memory
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleRepeatSpeech}
                    className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-zinc-800 hover:bg-zinc-700 text-xs text-amber-400 cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>Listen</span>
                  </button>
                  <span className="text-xs text-zinc-500 font-mono">
                    {currentAnswer.total_matches} source {currentAnswer.total_matches === 1 ? 'record' : 'records'}
                  </span>
                </div>
              </div>

              {/* Conversational Answer Typography */}
              <div className="p-4 rounded-2xl bg-zinc-950/90 border border-zinc-800/80">
                <p className="text-base sm:text-lg font-medium text-white leading-relaxed">
                  {currentAnswer.answer}
                </p>
              </div>

              {/* SOURCE ATTRIBUTION: Supporting Operational Records (Phase 5) */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-amber-400" />
                    <span>Supporting Source Records ({currentAnswer.matching_records.length})</span>
                  </h4>
                </div>

                {currentAnswer.matching_records.length === 0 ? (
                  <p className="text-xs text-zinc-500 italic p-3 rounded-xl bg-zinc-950 border border-zinc-800">
                    No verified records were found in database matching this criteria.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {currentAnswer.matching_records.map((rawRecord) => {
                      const record = entries.find((e) => e.id === rawRecord.id) || rawRecord;
                      return (
                      <div
                        key={record.id}
                        className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800/80 space-y-2 text-xs"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div className="flex items-center gap-2 flex-wrap">
                            <Badge type="status" value={record.status} />
                            <Badge type="priority" value={record.priority} />
                            <Badge type="category" value={record.category} />
                            <span className="font-mono text-zinc-500">#{record.id}</span>
                            <span className="font-semibold text-zinc-200">{record.title}</span>
                          </div>

                          {record.status !== 'resolved' && (
                            <button
                              onClick={() => onOpenResolve(record)}
                              className="px-3 py-1 rounded-lg bg-zinc-800 hover:bg-emerald-600 hover:text-white text-zinc-300 text-[11px] font-semibold transition-colors cursor-pointer self-start sm:self-auto"
                            >
                              Resolve
                            </button>
                          )}
                        </div>

                        {/* Preserved Verbatim Transcript */}
                        <div className="p-2.5 rounded-xl bg-zinc-900/60 border border-zinc-800/60 text-zinc-300 italic font-mono text-[11px]">
                          "{record.transcript}"
                        </div>

                        {/* Metadata chips */}
                        <div className="flex flex-wrap items-center gap-3 text-[11px] text-zinc-500 pt-0.5">
                          {record.location && (
                            <span className="flex items-center gap-1 text-zinc-400">
                              <MapPin className="w-3 h-3 text-amber-400" />
                              <span>{record.location}</span>
                            </span>
                          )}
                          {record.affected_item && (
                            <span className="flex items-center gap-1 text-zinc-400">
                              <Package className="w-3 h-3 text-blue-400" />
                              <span>{record.affected_item}</span>
                            </span>
                          )}
                          <span>Shift: <strong className="text-zinc-400">{record.shift_type}</strong></span>
                          <span>•</span>
                          <span>Logged by: <strong className="text-zinc-400">{record.logged_by}</strong></span>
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
                          <div className="p-2 rounded-lg bg-emerald-950/20 border border-emerald-500/20 text-emerald-400 text-[11px]">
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

          {/* Conversation History Area (Phase 9) */}
          {history.length > 1 && (
            <div className="p-6 rounded-3xl bg-zinc-900/40 border border-zinc-800/80 space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
                  <History className="w-3.5 h-3.5 text-zinc-400" />
                  <span>Previous Conversational Inquiries (This Session)</span>
                </h4>
                <button
                  onClick={() => setHistory([])}
                  className="text-[11px] text-zinc-500 hover:text-white"
                >
                  Clear history
                </button>
              </div>

              <div className="space-y-3">
                {history.slice(1, 5).map((turn) => (
                  <div key={turn.id} className="p-3.5 rounded-2xl bg-zinc-950 border border-zinc-800/60 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between text-zinc-500 text-[11px]">
                      <span className="font-semibold text-amber-400">Q: "{turn.query}"</span>
                      <span>{turn.timestamp}</span>
                    </div>
                    <p className="text-zinc-300">{turn.answer}</p>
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
              <div className="p-8 sm:p-10 rounded-3xl bg-gradient-to-b from-zinc-900 to-zinc-950 border border-zinc-800 shadow-2xl flex flex-col items-center justify-center text-center space-y-6 relative overflow-hidden">
                <div className="relative">
                  {isListening && (
                    <>
                      <div className="absolute inset-0 rounded-full bg-amber-500/30 animate-ping"></div>
                      <div className="absolute -inset-4 rounded-full bg-amber-500/15 animate-pulse"></div>
                    </>
                  )}

                  <button
                    onClick={toggleListening}
                    disabled={analyzing}
                    className={`relative w-28 h-28 rounded-full flex flex-col items-center justify-center transition-all duration-300 cursor-pointer shadow-2xl ${
                      isListening
                        ? 'bg-rose-500 hover:bg-rose-600 text-white shadow-rose-500/40 scale-105'
                        : 'bg-gradient-to-tr from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-zinc-950 shadow-amber-500/30 hover:scale-105 active:scale-95'
                    }`}
                  >
                    {isListening ? (
                      <>
                        <MicOff className="w-10 h-10 animate-bounce" />
                        <span className="text-[10px] font-bold uppercase tracking-wider mt-1">Stop</span>
                      </>
                    ) : (
                      <>
                        <Mic className="w-10 h-10" />
                        <span className="text-[10px] font-bold uppercase tracking-wider mt-1">Speak</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="space-y-1">
                  <p className="text-base font-semibold text-zinc-100">
                    {isListening ? 'Listening to operational update...' : 'Tap the microphone to speak'}
                  </p>
                  <p className="text-xs text-zinc-500">
                    {isListening
                      ? `Active language: ${language}. Speak naturally about any restaurant issue.`
                      : 'Or type directly in the editable transcript box below.'}
                  </p>
                </div>
              </div>

              {/* Editable Live Transcript Area */}
              <div className="p-6 rounded-3xl bg-zinc-900/60 border border-zinc-800 space-y-4 shadow-lg">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Edit2 className="w-4 h-4 text-amber-400" />
                    <h3 className="text-sm font-semibold text-zinc-200">
                      Editable Operational Transcript
                    </h3>
                  </div>
                  <span className="text-[11px] text-zinc-500">
                    {transcript.split(/\s+/).filter(Boolean).length} words
                  </span>
                </div>

                <textarea
                  rows={4}
                  value={transcript}
                  onChange={(e) => setTranscript(e.target.value)}
                  placeholder="Spoken words will appear here in real-time. You can also type or edit this text directly before analyzing."
                  className="w-full px-4 py-3 bg-zinc-950 border border-zinc-800 rounded-2xl text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 font-normal leading-relaxed transition-all"
                />

                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1">
                  <div className="flex items-center gap-2 w-full sm:w-auto">
                    <label className="text-xs text-zinc-400 shrink-0">Logged by:</label>
                    <input
                      type="text"
                      value={loggedBy}
                      onChange={(e) => setLoggedBy(e.target.value)}
                      className="px-2.5 py-1 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-zinc-200 focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                    {transcript && (
                      <button
                        onClick={() => setTranscript('')}
                        className="px-3 py-2 rounded-xl text-xs text-zinc-400 hover:text-white transition-colors"
                      >
                        Clear
                      </button>
                    )}
                    <button
                      onClick={() => handleAnalyze(transcript)}
                      disabled={analyzing || !transcript.trim()}
                      className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold text-xs uppercase tracking-wider transition-all disabled:opacity-40 flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-amber-500/20"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{analyzing ? 'Analyzing Speech...' : 'Analyze Operational Note'}</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {stage === 'preview' && preview && (
            <div className="space-y-6 animate-in fade-in duration-300">
              <div className="p-4 rounded-2xl bg-blue-500/10 border border-blue-500/20 text-xs text-blue-300 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-blue-400 animate-pulse"></span>
                  <span>
                    <strong>Stage B: Reviewing Extracted Operational Data</strong> — No record has been created in the database yet. Review, edit fields if needed, and explicitly confirm below.
                  </span>
                </div>
              </div>

              {preview.clarification_needed && preview.clarification_prompt && (
                <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-300 flex items-start gap-3">
                  <HelpCircle className="w-5 h-5 shrink-0 text-amber-400 mt-0.5" />
                  <div className="space-y-1">
                    <span className="font-bold uppercase tracking-wider block text-[11px] text-amber-400">
                      Clarification Suggested
                    </span>
                    <p>{preview.clarification_prompt}</p>
                  </div>
                </div>
              )}

              <div className="p-6 sm:p-8 rounded-3xl bg-zinc-900/90 border border-zinc-800 shadow-2xl space-y-6">
                <div className="flex items-center justify-between pb-4 border-b border-zinc-800">
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <span>Confirm Operational Record</span>
                  </h3>
                  <div className="flex items-center gap-2">
                    <Badge type="category" value={editCategory} />
                    <Badge type="priority" value={editPriority} />
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800/80 space-y-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400 block font-mono">
                    Original Verbatim Transcript (Preserved 100%)
                  </span>
                  <p className="text-xs text-zinc-300 italic font-mono leading-relaxed">
                    "{preview.original_transcript}"
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="sm:col-span-2 space-y-1">
                    <label className="text-zinc-400 font-medium">Operational Issue Headline *</label>
                    <input
                      type="text"
                      required
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-zinc-100 focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-zinc-400 font-medium">Category</label>
                    <select
                      value={editCategory}
                      onChange={(e) => setEditCategory(e.target.value as Category)}
                      className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-zinc-200 focus:outline-none focus:border-amber-500 cursor-pointer capitalize"
                    >
                      <option value="kitchen">Kitchen</option>
                      <option value="inventory">Inventory</option>
                      <option value="maintenance">Maintenance</option>
                      <option value="front_of_house">Front of House</option>
                      <option value="staff">Staff</option>
                      <option value="general">General</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-zinc-400 font-medium">Priority Urgency</label>
                    <select
                      value={editPriority}
                      onChange={(e) => setEditPriority(e.target.value as Priority)}
                      className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-zinc-200 focus:outline-none focus:border-amber-500 cursor-pointer capitalize"
                    >
                      <option value="urgent">Urgent</option>
                      <option value="high">High</option>
                      <option value="medium">Medium</option>
                      <option value="low">Low</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-zinc-400 font-medium">Table Number or Location</label>
                    <input
                      type="text"
                      value={editLocation}
                      onChange={(e) => setEditLocation(e.target.value)}
                      placeholder="e.g. Table 4, Prep Area (optional)"
                      className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-zinc-400 font-medium">Order / Affected Item</label>
                    <input
                      type="text"
                      value={editAffectedItem}
                      onChange={(e) => setEditAffectedItem(e.target.value)}
                      placeholder="e.g. Freezer 2 Gasket, Packaging boxes (optional)"
                      className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-zinc-400 font-medium">Quantity</label>
                    <input
                      type="text"
                      value={editQuantity}
                      onChange={(e) => setEditQuantity(e.target.value)}
                      placeholder="e.g. 15 boxes, 2 burner (optional)"
                      className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-zinc-400 font-medium">Reason / Issue Symptoms</label>
                    <input
                      type="text"
                      value={editReason}
                      onChange={(e) => setEditReason(e.target.value)}
                      placeholder="e.g. Gasket loose, temperature rising (optional)"
                      className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  <div className="space-y-1 sm:col-span-2">
                    <label className="text-zinc-400 font-medium">Supplier or Responsible Person</label>
                    <input
                      type="text"
                      value={editResponsiblePerson}
                      onChange={(e) => setEditResponsiblePerson(e.target.value)}
                      placeholder="e.g. Chef Manoj, Metro Packaging, Technician (optional)"
                      className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-amber-500"
                    />
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-center justify-end gap-3 pt-4 border-t border-zinc-800">
                  <button
                    type="button"
                    onClick={() => {
                      setPreview(null);
                      setStage('input');
                    }}
                    className="w-full sm:w-auto px-4 py-2.5 rounded-xl text-xs font-semibold text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
                  >
                    Cancel (Discard)
                  </button>

                  <button
                    type="button"
                    onClick={() => setStage('input')}
                    className="w-full sm:w-auto px-4 py-2.5 rounded-xl text-xs font-semibold bg-zinc-800 hover:bg-zinc-700 text-zinc-200 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    <span>Edit Transcript</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleConfirm}
                    disabled={confirming || !editTitle.trim()}
                    className="w-full sm:w-auto px-6 py-2.5 rounded-xl text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-zinc-950 transition-colors disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-emerald-500/20"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{confirming ? 'Saving Record...' : 'Confirm & Save to Memory'}</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {stage === 'saved' && savedRecord && (
            <div className="p-8 rounded-3xl bg-gradient-to-b from-zinc-900 to-zinc-950 border border-emerald-500/30 shadow-2xl space-y-6 animate-in fade-in duration-300">
              <div className="flex items-center justify-between pb-4 border-b border-zinc-800">
                <div className="flex items-center gap-2 text-emerald-400 font-bold text-base">
                  <CheckCircle2 className="w-5 h-5" />
                  <span>Operational Memory Successfully Saved</span>
                </div>
                <span className="text-xs font-mono text-zinc-500">Record #{savedRecord.id}</span>
              </div>

              <div className="space-y-4">
                <div>
                  <span className="text-[10px] font-semibold text-zinc-500 uppercase tracking-wider block">
                    Committed Issue
                  </span>
                  <p className="text-lg font-bold text-white mt-0.5">{savedRecord.title}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Badge type="category" value={savedRecord.category} />
                  <Badge type="priority" value={savedRecord.priority} />
                  {savedRecord.location && (
                    <span className="px-2.5 py-0.5 rounded-md text-xs font-medium bg-zinc-800 text-zinc-300 border border-zinc-700/50">
                      📍 {savedRecord.location}
                    </span>
                  )}
                  {savedRecord.affected_item && (
                    <span className="px-2.5 py-0.5 rounded-md text-xs font-medium bg-zinc-800 text-zinc-300 border border-zinc-700/50">
                      📦 {savedRecord.affected_item}
                    </span>
                  )}
                </div>

                <div className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-1">
                  <span className="text-[10px] font-semibold text-zinc-500 uppercase tracking-wider block font-mono">
                    Preserved Raw Transcript
                  </span>
                  <p className="text-xs text-zinc-300 italic font-mono leading-relaxed">
                    "{savedRecord.transcript}"
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-zinc-800">
                <button
                  onClick={handleRepeatSpeech}
                  className="text-xs text-amber-400 hover:text-amber-300 flex items-center gap-1.5 cursor-pointer"
                >
                  <Volume2 className="w-4 h-4" />
                  <span>Repeat spoken confirmation</span>
                </button>

                <button
                  onClick={() => {
                    setTranscript('');
                    setPreview(null);
                    setSavedRecord(null);
                    setStage('input');
                  }}
                  className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-bold transition-all cursor-pointer shadow-md shadow-amber-500/20"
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
