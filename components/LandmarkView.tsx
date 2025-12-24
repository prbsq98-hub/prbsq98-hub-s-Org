
import React, { useState, useEffect, useRef } from 'react';
import { LandmarkInfo, LandmarkDetails, Language } from '../types';
import { decodePCM } from '../services/geminiService';

interface LandmarkViewProps {
  info: LandmarkInfo;
  details: LandmarkDetails;
  audioBase64: string | null;
  capturedImage: string;
  onReset: () => void;
  lang: Language;
}

const LandmarkView: React.FC<LandmarkViewProps> = ({ info, details, audioBase64, capturedImage, onReset, lang }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);
  const isRtl = lang === 'he';

  useEffect(() => {
    return () => {
      sourceRef.current?.stop();
      audioContextRef.current?.close();
    };
  }, []);

  const playAudio = async () => {
    if (!audioBase64) return;
    if (isPlaying) {
      sourceRef.current?.stop();
      setIsPlaying(false);
      return;
    }
    try {
      if (!audioContextRef.current) audioContextRef.current = new AudioContext();
      const buffer = await decodePCM(audioBase64, audioContextRef.current);
      const source = audioContextRef.current.createBufferSource();
      source.buffer = buffer;
      source.connect(audioContextRef.current.destination);
      source.onended = () => setIsPlaying(false);
      sourceRef.current = source;
      source.start();
      setIsPlaying(true);
    } catch (err) {
      console.error(err);
    }
  };

  const t = {
    recognized: isRtl ? 'אתר זוהה' : 'Landmark Recognized',
    match: isRtl ? 'דיוק' : 'Match',
    listen: isRtl ? 'האזן להיסטוריה' : 'Listen to History',
    stop: isRtl ? 'עצור קריינות' : 'Stop Narrative',
    context: isRtl ? 'הקשר היסטורי' : 'Historical Context',
    didYouKnow: isRtl ? 'הידעת?' : 'Did You Know?',
    visitorGuide: isRtl ? 'מדריך למבקר' : 'Visitor Guide',
    sources: isRtl ? 'מקורות מאומתים' : 'Verified Sources'
  };

  return (
    <div className="fixed inset-0 z-50 bg-black flex flex-col animate-in fade-in duration-500" dir={isRtl ? 'rtl' : 'ltr'}>
      <div className="relative h-2/5 w-full">
        <img src={`data:image/jpeg;base64,${capturedImage}`} className="w-full h-full object-cover" alt="Landmark" />
        <div className="absolute inset-0 ar-overlay flex flex-col justify-end p-6">
          <div className="flex justify-between items-end">
            <div>
              <p className="text-blue-400 text-xs font-bold tracking-[0.2em] uppercase mb-1">{t.recognized}</p>
              <h1 className="text-3xl font-bold text-white leading-tight">{info.name}</h1>
              <p className="text-white/60 text-sm">{info.city}, {info.country}</p>
            </div>
            <div className="glass px-3 py-1.5 rounded-full flex items-center space-x-2">
               <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
               <span className="text-[10px] font-bold text-white uppercase">{Math.round(info.confidence * 100)}% {t.match}</span>
            </div>
          </div>
        </div>
        <button onClick={onReset} className={`absolute top-6 ${isRtl ? 'right-6' : 'left-6'} w-10 h-10 rounded-full glass flex items-center justify-center text-white`}>
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
        </button>
      </div>

      <div className="flex-1 bg-[#050505] overflow-y-auto px-6 py-8 space-y-8 pb-32">
        <button onClick={playAudio} disabled={!audioBase64} className={`w-full flex items-center justify-center space-x-2 space-x-reverse py-4 rounded-2xl transition-all ${isPlaying ? 'bg-blue-600' : 'bg-white text-black font-semibold'}`}>
          {isPlaying ? <span>{t.stop}</span> : <span>{t.listen}</span>}
        </button>

        <section>
          <h2 className="text-lg font-bold text-white mb-3">{t.context}</h2>
          <p className="text-white/70 leading-relaxed text-sm">{details.history}</p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-white mb-4">{t.didYouKnow}</h2>
          <div className="grid gap-3">
            {details.interestingFacts.map((fact, i) => (
              <div key={i} className={`glass p-4 rounded-xl border-${isRtl ? 'r' : 'l'}-4 border-blue-500`}>
                <p className="text-sm text-white/80">{fact}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="glass p-5 rounded-2xl">
          <h2 className="text-md font-bold text-white mb-3">{t.visitorGuide}</h2>
          <p className="text-white/60 text-xs leading-relaxed">{details.visitorInfo}</p>
        </section>

        {details.sources.length > 0 && (
          <section>
            <h2 className="text-xs font-bold text-white/40 uppercase tracking-widest mb-3">{t.sources}</h2>
            <div className="flex flex-wrap gap-2">
              {details.sources.map((source, i) => (
                <a key={i} href={source.uri} target="_blank" rel="noopener noreferrer" className="text-[10px] glass px-3 py-1.5 rounded-full text-blue-400">
                  {source.title.substring(0, 30)}...
                </a>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};

export default LandmarkView;
