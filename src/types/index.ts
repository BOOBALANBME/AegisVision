export type ClinicianRole =
  | 'junior_resident'
  | 'attending_radiologist'
  | 'emergency_physician'
  | 'researcher_auditor';

export interface ClinicianProfile {
  id: ClinicianRole;
  label: string;
  badge: string;
  description: string;
  primaryFocus: string;
}

export type CTWindowPreset = 'brain' | 'bone' | 'subdural' | 'stroke';

export interface QualityMetrics {
  snr: number; // dB
  motionArtifactLevel: number; // 0 to 10
  beamHardening: 'None' | 'Mild' | 'Moderate' | 'Severe';
  sliceThicknessMm: number;
  missingSlices: number;
  passesGatekeeper: boolean;
  failureReason?: string;
}

export interface QuantitativeFindings {
  lesionType: string;
  location: string;
  volumeMl: number;
  huMin: number;
  huMax: number;
  huMean: number;
  midlineShiftMm: number;
  aspectsScore?: number; // 0-10 for MCA stroke
  mcUncertaintyEntropy: number; // 0 to 1
  ichScore?: number;
}

export interface SliceData {
  sliceIndex: number;
  sliceThickness: number;
  positionZ: number; // mm
  anatomicalLevel: string; // e.g. "Centrum Semiovale", "Basal Ganglia", "Midbrain"
  // Mask definition for lesion (if present on this slice)
  lesionCoordinates?: {
    cx: number; // relative 0-1
    cy: number;
    rx: number;
    ry: number;
    rotation?: number;
    huValue: number;
  };
  uncertaintyZones?: {
    cx: number;
    cy: number;
    rx: number;
    ry: number;
    entropy: number;
  }[];
  // Seed random generator parameters for realistic synthetic slice rendering
  sliceSeed: number;
  hasVentricularCavity?: boolean;
  hasCalcification?: boolean;
}

export interface PatientContext {
  id: string;
  age: number;
  gender: 'M' | 'F' | 'Other';
  presentation: string;
  symptoms: string[];
  timeFromOnset: string;
  nihssScore?: number;
  vitals: {
    bp: string;
    hr: number;
    gcs: number;
    glucose: number;
  };
}

export interface ScanCase {
  id: string;
  title: string;
  shortCode: string;
  modality: 'Non-Contrast Head CT' | 'MRI DWI/ADC' | 'CT Angiography';
  acquisitionDate: string;
  patient: PatientContext;
  qualityMetrics: QualityMetrics;
  quantitativeFindings: QuantitativeFindings;
  slices: SliceData[];
  groundTruthDiagnosis: string;
  severity: 'Critical' | 'Urgent' | 'Stable' | 'Invalid';
}

export interface AuditEntry {
  id: string;
  timestamp: string;
  clinicianName: string;
  clinicianRole: ClinicianRole;
  action: 'APPROVED' | 'MODIFIED' | 'REJECTED' | 'CALIPER_MEASURED' | 'QUERY_SUBMITTED';
  summary: string;
  previousValue?: string;
  newValue?: string;
  rationale?: string;
  cryptographicHash: string;
}

export interface CaliperMeasurement {
  id: string;
  type: 'midline_shift' | 'lesion_diameter' | 'hu_roi';
  startPoint: { x: number; y: number };
  endPoint: { x: number; y: number };
  distanceMm: number;
  huMean?: number;
  label: string;
}
