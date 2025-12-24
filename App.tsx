
import React, { useState, useCallback } from 'react';
import Camera from './components/Camera';
import LandmarkView from './components/LandmarkView';
import { identifyLandmark, fetchLandmarkDetails, generateAudioNarrative } from './services/geminiService';
import { LandmarkInfo, LandmarkDetails, ProcessingState, Language } from './types';

const App: React.FC = () => {
  const [lang, setLang] = useState<Language>('en');
  const [processing, setProcessing] = useState<ProcessingState>({
    isAnalyzing: false,
    isFetchingHistory: false,
    isGeneratingAudio: false,
  });

  const [landmark, setLandmark] = useState<LandmarkInfo | null>(null);
  const [details, setDetails] = useState<LandmarkDetails | null>(null);
  const [audioBase64, setAudioBase64] = useState<string | null>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);

  const processImage = useCallback(async (base64: string) => {
    setCapturedImage(base64);
    setProcessing({ isAnalyzing: true, isFetchingHistory: false, isGeneratingAudio: false });

    try {
      const info = await identifyLandmark(base64, lang);
      setLandmark(info);
      setProcessing(prev => ({ ...prev, isAnalyzing: false, isFetchingHistory: true }));

      const detailedInfo = await fetchLandmarkDetails(info, lang);
      setDetails(detailedInfo);
      setProcessing(prev => ({ ...prev, isFetchingHistory: false, isGeneratingAudio: true }));

      try {
        const audio = await generateAudioNarrative(
          `${detailedInfo.history} ${detailedInfo.interestingFacts.join('. ')}`,
          lang
        );
        setAudioBase64(audio);
      } catch (audioErr) {
        console.warn("Audio generation failed", audioErr);
      }
      
      setProcessing(prev => ({ ...prev, isGeneratingAudio: false }));
    } catch (err: any) {
      setProcessing({ 
        isAnalyzing: false, 
        isFetchingHistory: false, 
        isGeneratingAudio: false, 
        error: err.message
      });
    }
  }, [lang]);

  const reset = () => {
    setLandmark(null);
    setDetails(null);
    setAudioBase64(null);
    setCapturedImage(null);
    setProcessing({ isAnalyzing: false, isFetchingHistory: false, isGeneratingAudio: false });
  };

  const isRtl = lang === 'he';

  return (
    <div className={`h-screen w-full bg-black overflow-hidden flex flex-col ${isRtl ? 'font-sans' : ''}`} dir={isRtl ? 'rtl' : 'ltr'}>
      {/* Header */}
      <header className="fixed top-0 inset-x-0 z-40 p-6 flex justify-between items-center">
        <div className="flex items-center space-x-2 space-x-reverse">
          <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center">
             <div className="w-3 h-3 bg-white rounded-sm rotate-45" />
          </div>
          <span className="font-bold text-lg tracking-tight text-white">LandmarkLens</span>
        </div>
        
        <button 
          onClick={() => setLang(l => l === 'en' ? 'he' : 'en')}
          className="glass px-4 py-2 rounded-full text-xs font-bold text-white pointer-events-auto active:scale-90 transition-transform"
        >
          {lang === 'en' ? 'HEBREW | עברית' : 'ENGLISH | אנגלית'}
        </button>
      </header>

      {/* Main View */}
      {!landmark || !details ? (
        <Camera onCapture={processImage} isProcessing={processing.isAnalyzing} lang={lang} />
      ) : (
        <LandmarkView 
          info={landmark} 
          details={details} 
          audioBase64={audioBase64} 
          capturedImage={capturedImage!} 
          onReset={reset}
          lang={lang}
        />
      )}

      {/* Processing Loader */}
      {(processing.isAnalyzing || processing.isFetchingHistory || processing.isGeneratingAudio) && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xl">
          <div className="flex flex-col items-center max-w-xs text-center px-6">
            <div className="relative w-24 h-24 mb-6">
              <div className="absolute inset-0 rounded-full border-4 border-white/10" />
              <div className="absolute inset-0 rounded-full border-4 border-t-blue-500 animate-spin" />
            </div>
            <h2 className="text-xl font-bold mb-2 text-white">
              {processing.isAnalyzing && (isRtl ? "מזהה את האתר..." : "Identifying Landmark...")}
              {processing.isFetchingHistory && (isRtl ? "אוסף היסטוריה..." : "Gathering History...")}
              {processing.isGeneratingAudio && (isRtl ? "מכין סיור קולי..." : "Preparing Audio Tour...")}
            </h2>
          </div>
        </div>
      )}

      {/* Error Overlay */}
      {processing.error && (
        <div className="absolute inset-0 z-[60] flex items-center justify-center bg-black/90 p-6">
          <div className="glass p-8 rounded-3xl text-center max-w-sm">
            <h3 className="text-xl font-bold mb-2 text-white">{isRtl ? "שגיאת שירות" : "Service Error"}</h3>
            <p className="text-white/60 text-sm mb-6">{processing.error}</p>
            <button onClick={reset} className="w-full py-3 bg-white text-black font-bold rounded-xl">
              {isRtl ? "נסה שוב" : "Try Again"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
