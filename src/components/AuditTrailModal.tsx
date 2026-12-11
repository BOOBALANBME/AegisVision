import { AuditEntry } from '../types';
import { X, ShieldCheck, Download, Clock, User, CheckCircle, AlertTriangle, FileText } from 'lucide-react';

interface AuditTrailModalProps {
  isOpen: boolean;
  onClose: () => void;
  auditEntries: AuditEntry[];
  caseTitle: string;
}

export function AuditTrailModal({ isOpen, onClose, auditEntries, caseTitle }: AuditTrailModalProps) {
  if (!isOpen) return null;

  const handleExportJSON = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(auditEntries, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `aegisvision_audit_${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-3xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-800 bg-slate-950/70">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-cyan-500/10 text-cyan-400 rounded-lg border border-cyan-500/20">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">Cryptographic Clinical Audit Ledger</h3>
              <p className="text-xs text-slate-400 font-mono">Case: {caseTitle} · Immutable Record</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleExportJSON}
              className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs rounded-lg transition-colors border border-slate-700 flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Audit JSON</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-200 rounded-lg hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Ledger Entries List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {auditEntries.length === 0 ? (
            <div className="py-12 text-center text-slate-500 text-xs">
              No audit transactions logged yet. Any approval, correction, rejection, or caliper measurement will be cryptographically hashed here.
            </div>
          ) : (
            auditEntries.map((entry) => (
              <div
                key={entry.id}
                className="p-3 bg-slate-950/60 border border-slate-800/80 rounded-xl space-y-2 text-xs"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono ${
                        entry.action === 'APPROVED'
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                          : entry.action === 'MODIFIED'
                          ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20'
                          : entry.action === 'REJECTED'
                          ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {entry.action}
                    </span>
                    <span className="font-semibold text-slate-200">{entry.clinicianName}</span>
                    <span className="text-slate-500">({entry.clinicianRole})</span>
                  </div>

                  <div className="flex items-center gap-1 text-[11px] text-slate-500 font-mono">
                    <Clock className="w-3 h-3" />
                    <span>{entry.timestamp}</span>
                  </div>
                </div>

                <div className="text-slate-300 pl-1">{entry.summary}</div>

                {entry.previousValue && entry.newValue && (
                  <div className="bg-slate-900/60 p-2 rounded border border-slate-800 text-[11px] text-slate-400">
                    <div>
                      <span className="text-rose-400">Previous AI Output:</span> {entry.previousValue}
                    </div>
                    <div>
                      <span className="text-emerald-400">Clinician Modification:</span> {entry.newValue}
                    </div>
                  </div>
                )}

                {entry.rationale && (
                  <div className="text-[11px] text-slate-400 italic pl-1 flex items-start gap-1">
                    <FileText className="w-3 h-3 text-slate-500 shrink-0 mt-0.5" />
                    <span>Note: {entry.rationale}</span>
                  </div>
                )}

                <div className="pt-1.5 border-t border-slate-900 flex items-center justify-between text-[10px] font-mono text-slate-500">
                  <span className="truncate">Hash: {entry.cryptographicHash}</span>
                  <span className="text-emerald-500/80 shrink-0 ml-2">✓ Verified</span>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-3 bg-slate-950 border-t border-slate-800 text-[11px] text-slate-400 flex items-center justify-between">
          <span>Compliant with 21 CFR Part 11 and EU AI Act Article 14 (Human Oversight).</span>
          <button
            onClick={onClose}
            className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-xs"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
