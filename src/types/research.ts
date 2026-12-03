export type DetectionSensitivity = 'standard' | 'strict' | 'lenient';
export type ReportLanguage = 'th' | 'en';
export type ResearchField =
  | 'education_social'
  | 'science_engineering'
  | 'health_medical'
  | 'business_management'
  | 'humanities';

export type VerdictClassification =
  | 'likely_human'
  | 'mixed_ai_assisted'
  | 'likely_ai_generated';

export type PassageRiskLevel = 'high_ai' | 'mixed_ai' | 'human';

export interface StylometricStats {
  wordCount: number;
  sentenceCount: number;
  avgSentenceLength: number;
  sentenceLengthStdDev: number;
  burstinessScore: number; // 0-100: lower = more uniform (AI-like), higher = varied (human-like)
  lexicalDiversityTTR: number; // 0-100 percentage
  aiPhraseHits: string[];
  isEstimatedFromPdf: boolean;
}

export interface ForensicSignalItem {
  key:
    | 'stylistic_uniformity'
    | 'ai_phrasing_density'
    | 'empirical_specificity_deficit'
    | 'citation_anomaly';
  label: string;
  riskScore: number; // 0-100 (higher = stronger AI signal)
  status: 'low' | 'moderate' | 'high';
  evidenceSummary: string;
}

export interface PassageForensicItem {
  id: string;
  section: string;
  classification: PassageRiskLevel;
  aiProbability: number; // 0-100
  excerpt: string;
  forensicTriggers: string[];
  explanation: string;
  humanizationSuggestion: string;
}

export interface ExtractedCitationItem {
  citationText: string;
  inTextMarker: string;
  initialAssessment: 'plausible' | 'suspicious_formatting' | 'potentially_fabricated';
  reason: string;
}

export interface OralDefenseQuestion {
  targetSection: string;
  question: string;
  whatToLookFor: string;
}

export interface GroundingWebSource {
  title: string;
  uri: string;
}

export interface CitationWebVerificationResult {
  summaryMarkdown: string;
  sources: GroundingWebSource[];
  verifiedAt: string;
}

export interface AIDetectionConfig {
  field: ResearchField;
  sensitivity: DetectionSensitivity;
  reportLanguage: ReportLanguage;
  customContext?: string;
}

export interface AIDetectionReport {
  id: string;
  createdAt: string;
  title: string;
  authors: string;
  field: ResearchField;
  sensitivity: DetectionSensitivity;
  reportLanguage: ReportLanguage;
  sourceMeta: {
    fileName?: string;
    inputMode: 'upload' | 'paste' | 'sample';
  };
  verdict: {
    classification: VerdictClassification;
    label: string;
    aiLikelihoodPercent: number; // 0-100
    humanLikelihoodPercent?: number; // 100 - aiLikelihoodPercent
    confidenceLevel: 'high' | 'medium' | 'low';
    confidenceLabel: string;
    summary: string;
  };
  stylometrics: StylometricStats;
  forensicSignals: ForensicSignalItem[];
  passages: PassageForensicItem[];
  extractedCitations: ExtractedCitationItem[];
  citationVerification?: CitationWebVerificationResult;
  oralDefenseQuestions: OralDefenseQuestion[];
  humanIndicators: string[];
  aiIndicators: string[];
  manuscriptDigest: string;
}

export interface FollowupMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
}
