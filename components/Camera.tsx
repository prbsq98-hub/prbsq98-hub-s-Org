
import React, { useRef, useState, useCallback, useEffect } from 'react';
import { Language } from '../types';

interface CameraProps {
  onCapture: (base64: string) => void;
  isProcessing: boolean;
  lang: Language;
}

const Camera: React.FC<CameraProps> = ({ onCapture, isProcessing, lang }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);

  const startCamera = useCallback(async () => {
    try {
      const s = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'environment' }, 
        audio: false 
      });
      setStream(s);
      if (videoRef.current) videoRef.current.srcObject = s;
    } catch (err) {
      console.error("Camera access denied:", err);
    }
  }, []);

  useEffect(() => {
    startCamera();
    return () => stream?.getTracks().forEach(track => track.stop());
  }, [startCamera]);

  const capture = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
        onCapture(dataUrl.split(',')[1]);
      }
    }
  };

  return (
    <div className="relative w-full h-full bg-black flex flex-col items-center justify-center overflow-hidden">
      <video ref={videoRef} autoPlay playsInline muted className="absolute inset-0 w-full h-full object-cover" />
      <canvas ref={canvasRef} className="hidden" />
      <div className="absolute inset-0 pointer-events-none opacity-20">
        <div className="w-full h-full border-[0.5px] border-white/30 grid grid-cols-3 grid-rows-3">
          {[...Array(9)].map((_, i) => <div key={i} className="border-[0.5px] border-white/20" />)}
        </div>
      </div>
      {!isProcessing && (
        <div className="absolute bottom-10 flex flex-col items-center space-y-6">
          <button onClick={capture} className="w-20 h-20 rounded-full bg-white/10 backdrop-blur-md border-4 border-white flex items-center justify-center active:scale-95 transition-all shadow-2xl">
            <div className="w-16 h-16 rounded-full bg-white" />
          </button>
          <p className="text-white font-medium tracking-widest uppercase text-sm">
            {lang === 'he' ? 'לחץ לזיהוי האתר' : 'Tap to identify landmark'}
          </p>
        </div>
      )}
    </div>
  );
};

export default Camera;
