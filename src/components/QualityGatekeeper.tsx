import { useState } from 'react';
import { QualityMetrics } from '../types';
import { ShieldCheck, ShieldAlert, AlertTriangle, RefreshCw, CheckCircle, HelpCircle } from 'lucide-react';

interface QualityGatekeeperProps {
  metrics: QualityMetrics;
  onForceOverride: () => void;
  onRequestRescan: () => void;
}

export function QualityGatekeeper({ metrics, onForceOverride, onRequestRescan }: QualityGatekeeperProps) {
  const [showDetails, setShowDetails] = useState(false);

  const passes = metrics.passesGatekeeper;
  const snrStatus = metrics.snr >= 14 ? 'Optimal' : 'Sub-Threshold';
  const motionStatus = metrics.motionArtifactLevel < 3 ? 'Minimal' : metrics.motionArtifactLevel < 6 ? 'Moderate' : 'Severe Degradation';

  return (
    <div className={`p-4 border rounded-xl transition-all ${
      passes 
        ? 'bg-slate-900/60 border-slate-800' 
        : 'bg-rose-950/20 border-rose-900/60 ring-1 ring-rose-600/30'
    }`}>
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className={`p-2.5 rounded-lg shrink-0 ${
            passes ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
          }`}>
            {passes ? <ShieldCheck className="w-5 h-5" /> : <ShieldAlert className="w-5 h-5" />}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs uppercase tracking-wider font-mono text-slate-400">Stage 1 · Quality Gatekeeper</span>
              <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                passes ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
              }`}>
                {passes ? 'Diagnostic Grade' : 'Safety Intercept Triggered'}
              </span>
            </div>
            <h3 className="text-sm font-semibold text-white mt-1">
              {passes 
                ? 'Scan Quality Verified for Autonomous Segmentation' 
                : 'Scan Fails Safety Threshold — Re-scan Mandated'}
            </h3>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed">
              {passes
                ? 'Convolutional Quality Gatekeeper confirmed high SNR and minimal motion artifacts. Safe for downstream neural inference.'
                : metrics.failureReason || 'High motion amplitude or low SNR detected. Diagnostic inference halted to prevent misleading hallucinations.'}
            </p>
          </div>
        </div>

        <button
          onClick={() => setShowDetails(!showDetails)}
          className="text-xs text-slate-400 hover:text-slate-200 transition-colors flex items-center gap-1 shrink-0 px-2 py-1 bg-slate-800/60 rounded border border-slate-700/60"
        >
          <HelpCircle className="w-3.5 h-3.5" />
          <span>{showDetails ? 'Hide' : 'Telemetry'}</span>
        </button>
      </div>

      {/* Real-time Metric Indicators */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-3 pt-3 border-t border-slate-800/80 text-xs font-mono">
        <div className="bg-slate-950/40 p-2 rounded border border-slate-800/50">
          <div className="text-[11px] text-slate-400">Signal-to-Noise (SNR)</div>
          <div className="flex items-baseline gap-1 mt-0.5">
            <span className={`text-base font-bold tabular-nums ${metrics.snr >= 14 ? 'text-emerald-400' : 'text-rose-400'}`}>
              {metrics.snr.toFixed(1)}
            </span>
            <span className="text-slate-500 text-[10px]">dB</span>
          </div>
          <div className="text-[10px] text-slate-500 mt-0.5">Min threshold: 14.0 dB</div>
        </div>

        <div className="bg-slate-950/40 p-2 rounded border border-slate-800/50">
          <div className="text-[11px] text-slate-400">Motion Artifact Index</div>
          <div className="flex items-baseline gap-1 mt-0.5">
            <span className={`text-base font-bold tabular-nums ${metrics.motionArtifactLevel < 4 ? 'text-emerald-400' : 'text-rose-400'}`}>
              {metrics.motionArtifactLevel.toFixed(1)}
            </span>
            <span className="text-slate-500 text-[10px]">/ 10</span>
          </div>
          <div className="text-[10px] text-slate-500 mt-0.5">{motionStatus}</div>
        </div>

        <div className="bg-slate-950/40 p-2 rounded border border-slate-800/50">
          <div className="text-[11px] text-slate-400">Beam Hardening</div>
          <div className="text-sm font-semibold mt-0.5 text-slate-200">
            {metrics.beamHardening}
          </div>
          <div className="text-[10px] text-slate-500 mt-0.5">Posterior fossa streak filter</div>
        </div>

        <div className="bg-slate-950/40 p-2 rounded border border-slate-800/50">
          <div className="text-[11px] text-slate-400">Slice Thickness</div>
          <div className="flex items-baseline gap-1 mt-0.5">
            <span className="text-base font-bold text-slate-200 tabular-nums">
              {metrics.sliceThicknessMm}
            </span>
            <span className="text-slate-500 text-[10px]">mm</span>
          </div>
          <div className="text-[10px] text-slate-500 mt-0.5">Volumetric spacing 100%</div>
        </div>
      </div>

      {/* Safety Intercept Action Bar when Gatekeeper Fails */}
      {!passes && (
        <div className="mt-3 pt-3 border-t border-rose-900/40 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs text-rose-300">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>Downstream AI inference is blocked to prevent clinical misinterpretation.</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={onRequestRescan}
              className="px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded text-xs font-medium transition-colors flex items-center gap-1.5 shadow-sm"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Request Priority Re-Scan</span>
            </button>
            <button
              onClick={onForceOverride}
              className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-xs transition-colors border border-slate-700"
              title="Manual override for emergency triage with logged rationale"
            >
              Clinician Override (Log to Audit)
            </button>
          </div>
        </div>
      )}

      {/* Expanded Telemetry Explainer */}
      {showDetails && (
        <div className="mt-3 pt-3 border-t border-slate-800 text-xs text-slate-300 space-y-1.5 bg-slate-950/60 p-3 rounded-lg">
          <div className="font-semibold text-slate-200 flex items-center gap-1.5">
            <CheckCircle className="w-3.5 h-3.5 text-cyan-400" />
            <span>Why Quality Gating Matters in Neuro-Radiology</span>
          </div>
          <p className="text-slate-400 leading-relaxed">
            Conventional medical AI models produce confident predictions even on degraded or corrupted scans,
            mistaking patient head movement for territorial infarctions or obscuring subdural hematomas. AegisVision
            enforces an automated pre-inference safety gatekeeper that calculates harmonic signal variance across
            every DICOM slice. Scans under 14 dB SNR trigger an alert instead of an unreliable diagnosis.
          </p>
        </div>
      )}
    </div>
  );
}
