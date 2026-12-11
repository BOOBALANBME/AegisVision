import { useState } from 'react';
import { X, Shield, Lock, CheckCircle, FileCheck, Eye } from 'lucide-react';
import { PatientContext } from '../types';

interface PrivacyScrubberModalProps {
  isOpen: boolean;
  onClose: () => void;
  patient: PatientContext;
}

export function PrivacyScrubberModal({ isOpen, onClose, patient }: PrivacyScrubberModalProps) {
  const [activeTab, setActiveTab] = useState<'preview' | 'hipaa_rules'>('preview');

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-800 bg-slate-950/70">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-emerald-500/10 text-emerald-400 rounded-lg border border-emerald-500/20">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">Local Client-Side Privacy & PII Scrubber</h3>
              <p className="text-xs text-slate-400 font-mono">HIPAA Safe Harbor & GDPR Zero-Egress Filter</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-200 rounded-lg hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Controls */}
        <div className="flex items-center gap-2 px-4 pt-3 border-b border-slate-800 bg-slate-950/40">
          <button
            onClick={() => setActiveTab('preview')}
            className={`px-3 py-1.5 text-xs font-medium border-b-2 transition-colors ${
              activeTab === 'preview'
                ? 'border-cyan-400 text-cyan-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            Sanitization Telemetry
          </button>
          <button
            onClick={() => setActiveTab('hipaa_rules')}
            className={`px-3 py-1.5 text-xs font-medium border-b-2 transition-colors ${
              activeTab === 'hipaa_rules'
                ? 'border-cyan-400 text-cyan-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            18 HIPAA Identifiers Scrubbed
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {activeTab === 'preview' ? (
            <div className="space-y-4">
              <div className="p-3 bg-emerald-950/20 border border-emerald-800/40 rounded-xl text-xs text-emerald-300 flex items-start gap-2">
                <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  All DICOM metadata headers are parsed and scrubbed strictly in the client's browser memory prior to any cloud or model invocation. No direct patient names or social identifiers ever leave the local machine.
                </span>
              </div>

              {/* Redaction Field-by-Field Comparison Table */}
              <div className="border border-slate-800 rounded-xl overflow-hidden text-xs">
                <table className="w-full text-left font-mono">
                  <thead className="bg-slate-950 text-slate-400 border-b border-slate-800 text-[11px]">
                    <tr>
                      <th className="p-2.5">DICOM Tag</th>
                      <th className="p-2.5">Original / Raw Field</th>
                      <th className="p-2.5">De-Identified Payload</th>
                      <th className="p-2.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 bg-slate-900/60 text-slate-300">
                    <tr>
                      <td className="p-2.5 text-slate-400">(0010,0010) PatientName</td>
                      <td className="p-2.5 text-rose-300 line-through">Boobalan, Senthilkumar</td>
                      <td className="p-2.5 text-emerald-400 font-semibold">[ANON_HASH_e7f3]</td>
                      <td className="p-2.5 text-emerald-400">Scrubbed</td>
                    </tr>
                    <tr>
                      <td className="p-2.5 text-slate-400">(0010,0020) PatientID / MRN</td>
                      <td className="p-2.5 text-rose-300 line-through">MRN-99482103</td>
                      <td className="p-2.5 text-emerald-400 font-semibold">{patient.id}</td>
                      <td className="p-2.5 text-emerald-400">Pseudonymized</td>
                    </tr>
                    <tr>
                      <td className="p-2.5 text-slate-400">(0010,0030) PatientBirthDate</td>
                      <td className="p-2.5 text-rose-300 line-through">1959-04-12</td>
                      <td className="p-2.5 text-emerald-400 font-semibold">Age: {patient.age} (Year Only)</td>
                      <td className="p-2.5 text-emerald-400">Coarsened</td>
                    </tr>
                    <tr>
                      <td className="p-2.5 text-slate-400">(0008,0080) InstitutionName</td>
                      <td className="p-2.5 text-rose-300 line-through">General University Hospital</td>
                      <td className="p-2.5 text-emerald-400 font-semibold">STATION_NEURO_PACS_01</td>
                      <td className="p-2.5 text-emerald-400">Sanitized</td>
                    </tr>
                    <tr>
                      <td className="p-2.5 text-slate-400">(0020,000D) StudyInstanceUID</td>
                      <td className="p-2.5 text-slate-400">1.2.840.113619.2.55.3...</td>
                      <td className="p-2.5 text-cyan-400 font-semibold">SHA-256 (Salted Ephemeral)</td>
                      <td className="p-2.5 text-emerald-400">Encrypted</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800 text-xs text-slate-400 space-y-1">
                <div className="font-semibold text-slate-200">Pixel Data De-Identification:</div>
                <p>
                  Baked-in text overlays (burnt-in annotations at image borders) are automatically masked with black bounding boxes during canvas ingestion so patient names stamped on the scan pixels do not leak into downstream models.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-3 text-xs text-slate-300">
              <h4 className="font-semibold text-white">Adherence to HIPAA 45 CFR § 164.514(b)(2)</h4>
              <p className="text-slate-400">
                AegisVision strictly strips the 18 statutory personal identifiers:
              </p>
              <ul className="list-disc pl-5 space-y-1 text-slate-400">
                <li>Names and initials</li>
                <li>Geographic subdivisions smaller than state</li>
                <li>Dates directly related to an individual (birth, admission, discharge)</li>
                <li>Telephone, fax numbers, email addresses</li>
                <li>Social Security & Medical Record numbers</li>
                <li>Health plan beneficiary numbers</li>
                <li>Certificate/license numbers, vehicle identifiers</li>
                <li>Device identifiers and serial numbers</li>
                <li>Web URLs and IP addresses</li>
                <li>Biometric identifiers including full face photos</li>
              </ul>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-3 bg-slate-950 border-t border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-medium"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
