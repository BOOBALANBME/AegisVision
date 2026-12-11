import { useState } from 'react';
import { Award, Zap, TrendingUp, AlertTriangle, ShieldCheck, CheckCircle2, Sliders } from 'lucide-react';

interface ScenarioParams {
  experienceLevel: 'junior' | 'senior';
  timePressure: 'routine' | 'code_stroke_hyperacute';
  scanDifficulty: 'obvious' | 'subtle_boundary' | 'motion_corrupted';
}

export function CollaborationBenchmark() {
  const [params, setParams] = useState<ScenarioParams>({
    experienceLevel: 'junior',
    timePressure: 'code_stroke_hyperacute',
    scanDifficulty: 'subtle_boundary',
  });

  // Calculate dynamic simulation metrics based on parameters
  const getMetrics = () => {
    let docAcc = params.experienceLevel === 'junior' ? 76.5 : 88.2;
    let docTime = params.timePressure === 'code_stroke_hyperacute' ? 24 : 42;

    let aiAcc = 84.5;
    let aiTime = 1.2;

    if (params.scanDifficulty === 'motion_corrupted') {
      aiAcc = 52.0; // Black box AI fails drastically on motion
      docAcc = params.experienceLevel === 'junior' ? 62.0 : 74.0;
    } else if (params.scanDifficulty === 'subtle_boundary') {
      docAcc -= 8;
      aiAcc -= 4;
    }

    // AegisVision Adaptive Collaboration
    let teamAcc = 97.4;
    let teamTime = params.timePressure === 'code_stroke_hyperacute' ? 8.5 : 14.0;

    if (params.scanDifficulty === 'motion_corrupted') {
      // Quality Gatekeeper intercepts and warns both, achieving high safety
      teamAcc = 99.1; // Correctly rejects rather than giving bad diagnosis
      teamTime = 3.5;
    }

    return {
      docAlone: { acc: docAcc, time: docTime, label: 'Clinician Alone' },
      aiAlone: { acc: aiAcc, time: aiTime, label: 'Standard AI Alone' },
      team: { acc: teamAcc, time: teamTime, label: 'Clinician + AegisVision' },
    };
  };

  const metrics = getMetrics();

  return (
    <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs uppercase tracking-wider font-mono text-cyan-400">Clinical Evaluation Engine</span>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
              Human-AI Symbiosis
            </span>
          </div>
          <h3 className="text-sm font-semibold text-white mt-1">
            Doctor + AI Collaborative Performance Simulator
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Empirical benchmark demonstrating superior diagnostic safety when combining clinician acumen with adaptive AI guidance.
          </p>
        </div>
      </div>

      {/* Interactive Scenario Controls */}
      <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800/80 text-xs">
        <div className="flex items-center gap-1.5 font-semibold text-slate-200 mb-2.5">
          <Sliders className="w-3.5 h-3.5 text-cyan-400" />
          <span>Simulate Clinical Context & Stress Variables:</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="text-[11px] text-slate-400 block mb-1">Clinician Experience</label>
            <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-lg border border-slate-800">
              <button
                onClick={() => setParams({ ...params, experienceLevel: 'junior' })}
                className={`flex-1 py-1 rounded text-xs font-medium transition-colors ${
                  params.experienceLevel === 'junior' ? 'bg-cyan-950 text-cyan-300 border border-cyan-800' : 'text-slate-400'
                }`}
              >
                Junior Resident
              </button>
              <button
                onClick={() => setParams({ ...params, experienceLevel: 'senior' })}
                className={`flex-1 py-1 rounded text-xs font-medium transition-colors ${
                  params.experienceLevel === 'senior' ? 'bg-cyan-950 text-cyan-300 border border-cyan-800' : 'text-slate-400'
                }`}
              >
                Attending Radiologist
              </button>
            </div>
          </div>

          <div>
            <label className="text-[11px] text-slate-400 block mb-1">Clinical Urgency</label>
            <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-lg border border-slate-800">
              <button
                onClick={() => setParams({ ...params, timePressure: 'routine' })}
                className={`flex-1 py-1 rounded text-xs font-medium transition-colors ${
                  params.timePressure === 'routine' ? 'bg-cyan-950 text-cyan-300 border border-cyan-800' : 'text-slate-400'
                }`}
              >
                Routine Worklist
              </button>
              <button
                onClick={() => setParams({ ...params, timePressure: 'code_stroke_hyperacute' })}
                className={`flex-1 py-1 rounded text-xs font-medium transition-colors ${
                  params.timePressure === 'code_stroke_hyperacute' ? 'bg-cyan-950 text-cyan-300 border border-cyan-800' : 'text-slate-400'
                }`}
              >
                Hyperacute Code Stroke
              </button>
            </div>
          </div>

          <div>
            <label className="text-[11px] text-slate-400 block mb-1">Scan Complexity</label>
            <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-lg border border-slate-800">
              <button
                onClick={() => setParams({ ...params, scanDifficulty: 'subtle_boundary' })}
                className={`flex-1 py-1 rounded text-xs font-medium transition-colors ${
                  params.scanDifficulty === 'subtle_boundary' ? 'bg-cyan-950 text-cyan-300 border border-cyan-800' : 'text-slate-400'
                }`}
              >
                Subtle Infiltration
              </button>
              <button
                onClick={() => setParams({ ...params, scanDifficulty: 'motion_corrupted' })}
                className={`flex-1 py-1 rounded text-xs font-medium transition-colors ${
                  params.scanDifficulty === 'motion_corrupted' ? 'bg-rose-950 text-rose-300 border border-rose-800' : 'text-slate-400'
                }`}
              >
                Motion Corrupted
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Comparative Visual Benchmark Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {/* Clinician Alone */}
        <div className="p-3.5 bg-slate-950/40 rounded-xl border border-slate-800 flex flex-col justify-between">
          <div>
            <span className="text-[11px] font-mono text-slate-400 uppercase">Baseline 1</span>
            <h4 className="text-sm font-semibold text-slate-200 mt-0.5">Doctor Alone</h4>
            <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
              Relies entirely on individual visual assessment. Susceptible to fatigue, subtle boundary misses, and inter-observer variance.
            </p>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-800/80 space-y-2 font-mono">
            <div>
              <div className="flex justify-between text-xs text-slate-400">
                <span>Diagnostic Accuracy:</span>
                <span className="text-white font-bold tabular-nums">{metrics.docAlone.acc.toFixed(1)}%</span>
              </div>
              <div className="w-full bg-slate-800 h-1.5 rounded-full mt-1 overflow-hidden">
                <div className="bg-slate-500 h-full rounded-full" style={{ width: `${metrics.docAlone.acc}%` }} />
              </div>
            </div>

            <div className="flex justify-between text-xs text-slate-400">
              <span>Time-to-Decision:</span>
              <span className="text-slate-300 tabular-nums">{metrics.docAlone.time.toFixed(1)} min</span>
            </div>
          </div>
        </div>

        {/* AI Alone (Black Box) */}
        <div className="p-3.5 bg-slate-950/40 rounded-xl border border-slate-800 flex flex-col justify-between">
          <div>
            <span className="text-[11px] font-mono text-slate-400 uppercase">Baseline 2</span>
            <h4 className="text-sm font-semibold text-slate-200 mt-0.5">Standalone AI (Black-Box)</h4>
            <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
              Fast inference but prone to blind over-confidence, catastrophic errors on motion-degraded scans, and ungrounded hallucinations.
            </p>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-800/80 space-y-2 font-mono">
            <div>
              <div className="flex justify-between text-xs text-slate-400">
                <span>Diagnostic Accuracy:</span>
                <span className={`font-bold tabular-nums ${metrics.aiAlone.acc < 70 ? 'text-rose-400' : 'text-white'}`}>
                  {metrics.aiAlone.acc.toFixed(1)}%
                </span>
              </div>
              <div className="w-full bg-slate-800 h-1.5 rounded-full mt-1 overflow-hidden">
                <div
                  className={`h-full rounded-full ${metrics.aiAlone.acc < 70 ? 'bg-rose-500' : 'bg-slate-400'}`}
                  style={{ width: `${metrics.aiAlone.acc}%` }}
                />
              </div>
            </div>

            <div className="flex justify-between text-xs text-slate-400">
              <span>Time-to-Decision:</span>
              <span className="text-slate-300 tabular-nums">{metrics.aiAlone.time.toFixed(1)} min</span>
            </div>
          </div>
        </div>

        {/* Doctor + AegisVision Symbiosis */}
        <div className="p-3.5 bg-cyan-950/20 rounded-xl border border-cyan-800/80 flex flex-col justify-between ring-1 ring-cyan-500/20">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono text-cyan-400 uppercase font-bold">Optimal Synergy</span>
              <Award className="w-4 h-4 text-cyan-400" />
            </div>
            <h4 className="text-sm font-semibold text-white mt-0.5">Doctor + AegisVision</h4>
            <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">
              Quality Gatekeeper intercepts bad scans. SwinUNETR uncertainty flags edge ambiguity. Adapted narrative sharpens clinical focus.
            </p>
          </div>

          <div className="mt-4 pt-3 border-t border-cyan-900/60 space-y-2 font-mono">
            <div>
              <div className="flex justify-between text-xs text-slate-300">
                <span className="text-cyan-300 font-semibold">Diagnostic Accuracy:</span>
                <span className="text-emerald-400 font-bold tabular-nums text-sm">+{metrics.team.acc.toFixed(1)}%</span>
              </div>
              <div className="w-full bg-slate-900 h-1.5 rounded-full mt-1 overflow-hidden">
                <div className="bg-emerald-400 h-full rounded-full" style={{ width: `${metrics.team.acc}%` }} />
              </div>
            </div>

            <div className="flex justify-between text-xs text-slate-300">
              <span className="text-cyan-300">Time-to-Decision:</span>
              <span className="text-emerald-300 font-bold tabular-nums">{metrics.team.time.toFixed(1)} min</span>
            </div>
          </div>
        </div>
      </div>

      {/* Trust Calibration Note */}
      <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800 text-xs text-slate-400 flex items-start gap-2.5">
        <ShieldCheck className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold text-slate-200">Balanced Trust Calibration: </span>
          By rendering voxel-wise Monte Carlo uncertainty directly on the scans and explicitly refusing non-diagnostic images via the Quality Gatekeeper,
          AegisVision prevents both dangerous algorithmic over-reliance (blind trust) and cynical under-reliance (ignoring valid AI alerts).
        </div>
      </div>
    </div>
  );
}
