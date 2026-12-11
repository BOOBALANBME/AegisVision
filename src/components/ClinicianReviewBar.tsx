import { useState } from 'react';
import { ScanCase, ClinicianRole, AuditEntry } from '../types';
import { Check, Edit3, X, History, Lock, FileText } from 'lucide-react';

interface ClinicianReviewBarProps {
  currentCase: ScanCase;
  activeRole: ClinicianRole;
  onLogAudit: (entry: Omit<AuditEntry, 'id' | 'timestamp' | 'cryptographicHash'>) => void;
  onOpenAuditTrail: () => void;
  auditCount: number;
}

export function ClinicianReviewBar({
  currentCase,
  activeRole,
  onLogAudit,
  onOpenAuditTrail,
  auditCount,
}: ClinicianReviewBarProps) {
  const [isModifying, setIsModifying] = useState(false);
  const [modifiedDiagnosis, setModifiedDiagnosis] = useState('');
  const [rationale, setRationale] = useState('');
  const [signedName, setSignedName] = useState('Dr. S. Boobalan, MD');

  const handleApprove = () => {
    onLogAudit({
      clinicianName: signedName,
      clinicianRole: activeRole,
      action: 'APPROVED',
      summary: `Clinician verified AI findings: ${currentCase.quantitativeFindings.lesionType} (${currentCase.quantitativeFindings.volumeMl} mL, Shift: ${currentCase.quantitativeFindings.midlineShiftMm} mm).`,
      rationale: rationale || 'Findings concordant with clinical neurological deficit.',
    });
    setRationale('');
  };

  const handleReject = () => {
    onLogAudit({
      clinicianName: signedName,
      clinicianRole: activeRole,
      action: 'REJECTED',
      summary: `Clinician rejected AI automated output for ${currentCase.title}.`,
      rationale: rationale || 'Clinical discrepancy or artifact suspected. Autonomous findings discarded.',
    });
    setRationale('');
  };

  const handleSaveModification = () => {
    if (!modifiedDiagnosis.trim()) return;
    onLogAudit({
      clinicianName: signedName,
      clinicianRole: activeRole,
      action: 'MODIFIED',
      summary: `Clinician adjusted diagnostic classification to: ${modifiedDiagnosis}`,
      previousValue: currentCase.quantitativeFindings.lesionType,
      newValue: modifiedDiagnosis,
      rationale: rationale || 'Refined based on multi-planar and clinical assessment.',
    });
    setIsModifying(false);
    setModifiedDiagnosis('');
    setRationale('');
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Clinician Signature & Governance Label */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs text-slate-300">
            <Lock className="w-3.5 h-3.5 text-cyan-400" />
            <span className="font-semibold">Human-in-the-Loop Governance:</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-slate-400">Signed as:</span>
            <input
              type="text"
              value={signedName}
              onChange={(e) => setSignedName(e.target.value)}
              className="text-xs bg-slate-950 border border-slate-700/80 rounded px-2 py-0.5 text-white font-mono"
            />
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          {!isModifying ? (
            <>
              <button
                onClick={handleApprove}
                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 shadow-sm"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Approve AI Finding</span>
              </button>

              <button
                onClick={() => {
                  setModifiedDiagnosis(currentCase.quantitativeFindings.lesionType);
                  setIsModifying(true);
                }}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-medium transition-colors border border-slate-700 flex items-center gap-1.5"
              >
                <Edit3 className="w-3.5 h-3.5 text-cyan-400" />
                <span>Modify / Correct</span>
              </button>

              <button
                onClick={handleReject}
                className="px-3 py-1.5 bg-rose-950/60 hover:bg-rose-900/80 text-rose-300 rounded-lg text-xs font-medium transition-colors border border-rose-800/60 flex items-center gap-1.5"
              >
                <X className="w-3.5 h-3.5" />
                <span>Reject Suggestion</span>
              </button>

              <button
                onClick={onOpenAuditTrail}
                className="px-2.5 py-1.5 bg-slate-800/80 hover:bg-slate-700 text-slate-300 rounded-lg text-xs transition-colors border border-slate-700 flex items-center gap-1"
                title="View Cryptographic Decision Audit Trail"
              >
                <History className="w-3.5 h-3.5 text-cyan-400" />
                <span>Audit Ledger ({auditCount})</span>
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={modifiedDiagnosis}
                onChange={(e) => setModifiedDiagnosis(e.target.value)}
                placeholder="Adjusted diagnosis..."
                className="bg-slate-950 border border-slate-700 rounded px-2.5 py-1 text-xs text-white w-64"
              />
              <button
                onClick={handleSaveModification}
                className="px-3 py-1 bg-cyan-600 hover:bg-cyan-500 text-white rounded text-xs font-medium"
              >
                Confirm Correction
              </button>
              <button
                onClick={() => setIsModifying(false)}
                className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-400 rounded text-xs"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Optional Rationale / Clinical Note Field */}
      <div className="mt-2.5 pt-2 border-t border-slate-800 flex items-center gap-2">
        <FileText className="w-3.5 h-3.5 text-slate-500 shrink-0" />
        <input
          type="text"
          value={rationale}
          onChange={(e) => setRationale(e.target.value)}
          placeholder="Add clinical observation or justification note to the immutable audit record (optional)..."
          className="flex-1 bg-transparent text-xs text-slate-300 placeholder-slate-500 focus:outline-none"
        />
      </div>
    </div>
  );
}
