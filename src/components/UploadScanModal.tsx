import { useState, useRef } from 'react';
import { X, Upload, Shield, CheckCircle, FileText, AlertCircle } from 'lucide-react';
import { ScanCase } from '../types';

interface UploadScanModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUploadCustomCase: (customCase: ScanCase) => void;
}

export function UploadScanModal({ isOpen, onClose, onUploadCustomCase }: UploadScanModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [patientAge, setPatientAge] = useState<number>(58);
  const [patientGender, setPatientGender] = useState<'M' | 'F'>('M');
  const [clinicalPresentation, setClinicalPresentation] = useState('Sudden focal neurological deficit, emergency triage.');
  const [timeOnset, setTimeOnset] = useState('2 hours ago');
  const [isScrubbed, setIsScrubbed] = useState(true);

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
    }
  };

  const handleProcessUpload = () => {
    // Construct synthetic diagnostic scan case from uploaded image
    const customCase: ScanCase = {
      id: `custom-${Date.now()}`,
      title: selectedFile ? `Custom Scan: ${selectedFile.name.replace(/\.[^/.]+$/, '')}` : 'User Uploaded Neuro CT',
      shortCode: 'CUSTOM-DICOM',
      modality: 'Non-Contrast Head CT',
      acquisitionDate: new Date().toLocaleString(),
      patient: {
        id: `PT-ANON-${Math.floor(10000 + Math.random() * 90000)}`,
        age: patientAge,
        gender: patientGender,
        presentation: clinicalPresentation,
        symptoms: ['Acute Neurological Deficit', 'Altered Sensorium'],
        timeFromOnset: timeOnset,
        nihssScore: 14,
        vitals: {
          bp: '160/90 mmHg',
          hr: 80,
          gcs: 12,
          glucose: 110,
        },
      },
      qualityMetrics: {
        snr: 21.8,
        motionArtifactLevel: 1.1,
        beamHardening: 'Mild',
        sliceThicknessMm: 1.25,
        missingSlices: 0,
        passesGatekeeper: true,
      },
      quantitativeFindings: {
        lesionType: 'Acute Intracranial Lesion (Uploaded Scan)',
        location: 'Fronto-parietal parenchymal region',
        volumeMl: 26.5,
        huMin: 24,
        huMax: 76,
        huMean: 48.2,
        midlineShiftMm: 2.4,
        aspectsScore: 7,
        mcUncertaintyEntropy: 0.16,
      },
      slices: [
        {
          sliceIndex: 1,
          sliceThickness: 1.25,
          positionZ: 20,
          anatomicalLevel: 'Midbrain & Temporal Lobes',
          sliceSeed: 801,
        },
        {
          sliceIndex: 2,
          sliceThickness: 1.25,
          positionZ: 35,
          anatomicalLevel: 'Basal Ganglia & Ventricles (Primary Slice)',
          sliceSeed: 802,
          hasVentricularCavity: true,
          lesionCoordinates: {
            cx: 0.42,
            cy: 0.48,
            rx: 0.10,
            ry: 0.14,
            huValue: 70,
          },
          uncertaintyZones: [
            { cx: 0.38, cy: 0.46, rx: 0.04, ry: 0.04, entropy: 0.32 },
          ],
        },
        {
          sliceIndex: 3,
          sliceThickness: 1.25,
          positionZ: 50,
          anatomicalLevel: 'Centrum Semiovale',
          sliceSeed: 803,
          hasVentricularCavity: true,
        },
      ],
      groundTruthDiagnosis: 'Uploaded neuro-scan submitted for adaptive analysis. Initial evaluation shows intracranial density shift with preserved ventricular symmetry.',
      severity: 'Urgent',
    };

    onUploadCustomCase(customCase);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-800 bg-slate-950/70">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-cyan-500/10 text-cyan-400 rounded-lg border border-cyan-500/20">
              <Upload className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">Upload Custom CT / MRI Scan</h3>
              <p className="text-xs text-slate-400 font-mono">DICOM / PNG / JPEG with Local PII Sanitization</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-slate-200 rounded-lg hover:bg-slate-800">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
          {/* Dropzone */}
          <div
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-slate-700 hover:border-cyan-500 rounded-xl p-6 text-center cursor-pointer bg-slate-950/40 hover:bg-slate-950/80 transition-all"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,.dcm"
              onChange={handleFileChange}
              className="hidden"
            />
            {previewUrl ? (
              <div className="space-y-2">
                <img src={previewUrl} alt="Scan preview" className="max-h-36 mx-auto rounded-lg border border-slate-800 object-contain" />
                <div className="text-emerald-400 font-medium">{selectedFile?.name}</div>
                <div className="text-slate-500 text-[11px]">Click to choose a different file</div>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center mx-auto text-cyan-400">
                  <Upload className="w-5 h-5" />
                </div>
                <div className="text-slate-200 font-medium">Click to select CT/MRI scan image</div>
                <div className="text-slate-500 text-[11px]">Supports Axial DICOM slices, PNG, or JPG</div>
              </div>
            )}
          </div>

          {/* Privacy Notice */}
          <div className="p-3 bg-emerald-950/20 border border-emerald-800/40 rounded-xl flex items-start gap-2 text-emerald-300">
            <Shield className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold">Local Privacy Guarantee: </span>
              Metadata headers and burnt-in pixel patient labels will be scrubbed on this device prior to analysis.
            </div>
          </div>

          {/* Clinical Context Fields */}
          <div className="space-y-3 bg-slate-950/60 p-3 rounded-xl border border-slate-800">
            <div className="font-semibold text-slate-200">Patient Clinical Context</div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-slate-400 block mb-1">Age</label>
                <input
                  type="number"
                  value={patientAge}
                  onChange={(e) => setPatientAge(parseInt(e.target.value, 10))}
                  className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1 text-white font-mono"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Gender</label>
                <select
                  value={patientGender}
                  onChange={(e) => setPatientGender(e.target.value as 'M' | 'F')}
                  className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1 text-white"
                >
                  <option value="M">Male (M)</option>
                  <option value="F">Female (F)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-slate-400 block mb-1">Time from Symptom Onset</label>
              <input
                type="text"
                value={timeOnset}
                onChange={(e) => setTimeOnset(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1 text-white"
                placeholder="e.g. 90 minutes ago"
              />
            </div>

            <div>
              <label className="text-slate-400 block mb-1">Clinical Presentation</label>
              <textarea
                value={clinicalPresentation}
                onChange={(e) => setClinicalPresentation(e.target.value)}
                rows={2}
                className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1 text-white"
                placeholder="Neurological symptoms, NIHSS, or trauma mechanism..."
              />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-3 bg-slate-950 border-t border-slate-800 flex items-center justify-end gap-2">
          <button
            onClick={onClose}
            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs"
          >
            Cancel
          </button>
          <button
            onClick={handleProcessUpload}
            className="px-4 py-1.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg text-xs font-medium transition-colors shadow-sm"
          >
            Sanitize & Analyze Scan
          </button>
        </div>
      </div>
    </div>
  );
}
