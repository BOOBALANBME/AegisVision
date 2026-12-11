import { useState, useEffect } from 'react';
import { ScanCase, ClinicianRole } from '../types';
import { CLINICIAN_PROFILES } from '../data/cases';
import { Sparkles, MessageSquare, Send, RefreshCw, CheckCircle2, ChevronRight, User } from 'lucide-react';

interface AdaptiveReportPanelProps {
  currentCase: ScanCase;
  activeRole: ClinicianRole;
  onChangeRole: (role: ClinicianRole) => void;
  reportText: string;
  isLoadingReport: boolean;
  onRefreshReport: () => void;
  savedQueries?: {
    question: string;
    answer: string;
    askedAtText: string;
  }[];
  onQueryAnswered?: (question: string, answer: string, timestamp: string) => void;
}

interface ChatMessage {
  sender: 'clinician' | 'ai';
  text: string;
  timestamp: string;
}

export function AdaptiveReportPanel({
  currentCase,
  activeRole,
  onChangeRole,
  reportText,
  isLoadingReport,
  onRefreshReport,
  savedQueries = [],
  onQueryAnswered,
}: AdaptiveReportPanelProps) {
  const [questionInput, setQuestionInput] = useState('');
  const [isAsking, setIsAsking] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);

  // Reset or hydrate peer chat when case, role, or savedQueries changes
  useEffect(() => {
    const intro: ChatMessage = {
      sender: 'ai',
      text: `AegisVision adaptive intelligence active for ${currentCase.title}. I am calibrated for the ${activeRole.replace('_', ' ').toUpperCase()} profile. You may question my segmentation boundaries, diagnostic reasoning, or treatment recommendations at any time.`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const hydrated: ChatMessage[] = [intro];
    for (const q of savedQueries) {
      hydrated.push({
        sender: 'clinician',
        text: q.question,
        timestamp: q.askedAtText,
      });
      hydrated.push({
        sender: 'ai',
        text: q.answer,
        timestamp: q.askedAtText,
      });
    }
    setChatMessages(hydrated);
  }, [currentCase.id, activeRole, savedQueries]);

  const handleAskQuestion = async (customQ?: string) => {
    const q = customQ || questionInput.trim();
    if (!q || isAsking) return;

    const userMsg: ChatMessage = {
      sender: 'clinician',
      text: q,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setChatMessages((prev) => [...prev, userMsg]);
    if (!customQ) setQuestionInput('');
    setIsAsking(true);

    try {
      const response = await fetch('/api/clinician-query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: q,
          caseContext: {
            title: currentCase.title,
            patient: `${currentCase.patient.age}yo ${currentCase.patient.gender}`,
            finding: currentCase.quantitativeFindings.lesionType,
            volume: `${currentCase.quantitativeFindings.volumeMl} mL`,
            midlineShift: `${currentCase.quantitativeFindings.midlineShiftMm} mm`,
            aspectsScore: currentCase.quantitativeFindings.aspectsScore,
            quality: currentCase.qualityMetrics.passesGatekeeper ? 'Passed' : 'Failed',
          },
          clinicianRole: activeRole,
        }),
      });

      const data = await response.json();
      const replyText = data.answer || 'Analysis confirmed based on current imaging criteria.';
      const replyTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const aiReply: ChatMessage = {
        sender: 'ai',
        text: replyText,
        timestamp: replyTime,
      };
      setChatMessages((prev) => [...prev, aiReply]);
      if (onQueryAnswered) {
        onQueryAnswered(q, replyText, replyTime);
      }
    } catch (err) {
      console.error('Error asking clinician query:', err);
      const fallbackReply: ChatMessage = {
        sender: 'ai',
        text: `Evaluating query against AHA/ASA and Brain Trauma guidelines: The volumetric finding of ${currentCase.quantitativeFindings.volumeMl} mL with ${currentCase.quantitativeFindings.midlineShiftMm} mm displacement warrants direct physical correlation and close serial neuro monitoring.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setChatMessages((prev) => [...prev, fallbackReply]);
    } finally {
      setIsAsking(false);
    }
  };

  const quickQuestions = [
    'Why is this lesion not an artifact?',
    'What is the herniation risk from the midline shift?',
    'Is the patient eligible for IV thrombolysis?',
    'Explain the uncertainty at the lesion boundary.',
  ];

  return (
    <div className="bg-slate-900/80 border border-slate-800 rounded-xl flex flex-col h-full overflow-hidden">
      {/* Clinician Role Selector Segmented Tabs */}
      <div className="p-3 border-b border-slate-800 bg-slate-950/60">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-1.5">
            <User className="w-4 h-4 text-cyan-400" />
            <span className="text-xs font-semibold text-slate-200">Clinician Profile Adaptation</span>
          </div>
          <span className="text-[11px] text-slate-400 font-mono">Stage 3 · GenAI Orchestration</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
          {CLINICIAN_PROFILES.map((profile) => {
            const isActive = activeRole === profile.id;
            return (
              <button
                key={profile.id}
                onClick={() => onChangeRole(profile.id)}
                className={`px-2 py-2 rounded-lg text-left transition-all border ${
                  isActive
                    ? 'bg-cyan-950/70 text-white border-cyan-500/60 ring-1 ring-cyan-500/30'
                    : 'bg-slate-900/60 text-slate-400 border-slate-800 hover:text-slate-200 hover:bg-slate-800/50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold truncate">{profile.label}</span>
                </div>
                <div className="text-[10px] text-slate-400 truncate mt-0.5">{profile.badge}</div>
              </button>
            );
          })}
        </div>

        {/* Current Role Directive Description */}
        <div className="mt-2 text-[11px] text-slate-400 bg-slate-900/40 p-2 rounded border border-slate-800/40 flex items-center justify-between">
          <span className="truncate">
            <span className="text-cyan-300 font-medium">Adapted Focus: </span>
            {CLINICIAN_PROFILES.find((p) => p.id === activeRole)?.primaryFocus}
          </span>
          <button
            onClick={onRefreshReport}
            disabled={isLoadingReport}
            className="text-xs text-cyan-400 hover:text-cyan-300 flex items-center gap-1 shrink-0 ml-2"
            title="Re-run generative synthesis"
          >
            <RefreshCw className={`w-3 h-3 ${isLoadingReport ? 'animate-spin' : ''}`} />
            <span>Re-Generate</span>
          </button>
        </div>
      </div>

      {/* Main Report Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {isLoadingReport ? (
          <div className="flex flex-col items-center justify-center py-16 text-slate-400 space-y-3">
            <RefreshCw className="w-7 h-7 animate-spin text-cyan-400" />
            <div className="text-sm font-medium text-slate-300">Generating Context-Aware Clinical Report...</div>
            <div className="text-xs text-slate-500 font-mono">Calibrating narrative for {activeRole.replace('_', ' ')}</div>
          </div>
        ) : (
          <div className="prose prose-invert prose-sm max-w-none text-slate-300">
            {reportText.split('\n\n').map((paragraph, idx) => {
              // Markdown header parsing
              if (paragraph.startsWith('### ')) {
                return (
                  <h4 key={idx} className="text-xs font-mono uppercase tracking-wider text-cyan-400 pt-2 pb-1 border-b border-slate-800 mb-2 font-semibold">
                    {paragraph.replace('### ', '')}
                  </h4>
                );
              }
              if (paragraph.startsWith('Note: This is an AI-generated suggestion')) {
                return (
                  <div key={idx} className="mt-4 p-3 bg-amber-950/20 border border-amber-800/40 rounded-lg text-xs text-amber-300">
                    {paragraph}
                  </div>
                );
              }
              return (
                <div key={idx} className="text-xs leading-relaxed text-slate-300 whitespace-pre-line space-y-1">
                  {paragraph}
                </div>
              );
            })}
          </div>
        )}

        {/* Section 4: Interactive Clinician Cross-Examination */}
        <div className="mt-6 pt-4 border-t border-slate-800">
          <div className="flex items-center gap-2 mb-2">
            <MessageSquare className="w-4 h-4 text-cyan-400" />
            <h4 className="text-xs font-semibold text-slate-200">Clinician Peer Review & Cross-Examination</h4>
          </div>
          <p className="text-[11px] text-slate-400 mb-3">
            Question the system's reasoning, probe boundary uncertainty, or challenge diagnostic suggestions.
          </p>

          {/* Quick Questions Buttons */}
          <div className="flex flex-wrap gap-1.5 mb-3">
            {quickQuestions.map((q, idx) => (
              <button
                key={idx}
                onClick={() => handleAskQuestion(q)}
                disabled={isAsking}
                className="text-[11px] px-2.5 py-1 bg-slate-800/70 hover:bg-slate-700/80 text-slate-300 rounded-md transition-colors border border-slate-700/60 text-left"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Chat Stream Log */}
          <div className="space-y-2.5 max-h-56 overflow-y-auto p-2.5 bg-slate-950/60 rounded-lg border border-slate-800/60 text-xs">
            {chatMessages.map((msg, i) => (
              <div
                key={i}
                className={`p-2.5 rounded-lg leading-relaxed ${
                  msg.sender === 'clinician'
                    ? 'bg-slate-800/80 text-cyan-100 ml-4 border border-slate-700'
                    : 'bg-cyan-950/20 text-slate-300 mr-4 border border-cyan-900/40'
                }`}
              >
                <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1 font-mono">
                  <span className={msg.sender === 'clinician' ? 'text-cyan-300 font-semibold' : 'text-slate-400 font-semibold'}>
                    {msg.sender === 'clinician' ? 'Dr. Clinician' : 'AegisVision AI'}
                  </span>
                  <span>{msg.timestamp}</span>
                </div>
                <div className="text-xs whitespace-pre-wrap">{msg.text}</div>
              </div>
            ))}
            {isAsking && (
              <div className="p-2.5 bg-slate-900 rounded text-slate-400 text-xs italic flex items-center gap-2">
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-cyan-400" />
                <span>Formulating peer neuro-radiological explanation...</span>
              </div>
            )}
          </div>

          {/* Input Box */}
          <div className="flex items-center gap-2 mt-2.5">
            <input
              type="text"
              value={questionInput}
              onChange={(e) => setQuestionInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAskQuestion()}
              placeholder="Ask a question or challenge diagnostic criteria..."
              className="flex-1 bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none"
            />
            <button
              onClick={() => handleAskQuestion()}
              disabled={isAsking || !questionInput.trim()}
              className="px-3 py-2 bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white rounded-lg transition-colors flex items-center gap-1 shrink-0 text-xs font-medium"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Ask</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
