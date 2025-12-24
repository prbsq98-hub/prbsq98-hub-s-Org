
export type Language = 'en' | 'he';

export interface LandmarkInfo {
  name: string;
  city: string;
  country: string;
  confidence: number;
}

export interface LandmarkDetails {
  history: string;
  interestingFacts: string[];
  visitorInfo: string;
  sources: Array<{ title: string; uri: string }>;
}

export interface ProcessingState {
  isAnalyzing: boolean;
  isFetchingHistory: boolean;
  isGeneratingAudio: boolean;
  error?: string;
}

export interface RecognitionResult {
  landmark: LandmarkInfo | null;
  details: LandmarkDetails | null;
  audioUrl: string | null;
}
