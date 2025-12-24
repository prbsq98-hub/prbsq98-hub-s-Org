
import { GoogleGenAI, Type, Modality } from "@google/genai";
import { LandmarkInfo, LandmarkDetails, Language } from "../types";

const getAIClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) throw new Error("API Key is missing.");
  return new GoogleGenAI({ apiKey });
};

export const identifyLandmark = async (base64Image: string, lang: Language): Promise<LandmarkInfo> => {
  const ai = getAIClient();
  const langText = lang === 'he' ? 'Hebrew' : 'English';
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: {
        parts: [
          { inlineData: { mimeType: 'image/jpeg', data: base64Image } },
          { text: `Identify the landmark in this image. Return the result in ${langText}. Return a JSON object with: name, city, country, and your confidence score (0-1).` }
        ]
      },
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            city: { type: Type.STRING },
            country: { type: Type.STRING },
            confidence: { type: Type.NUMBER }
          },
          required: ['name', 'city', 'country', 'confidence']
        }
      }
    });

    if (!response.text) throw new Error("Empty identification response.");
    return JSON.parse(response.text);
  } catch (e: any) {
    console.error("Identification Error:", e);
    throw new Error(lang === 'he' ? "זיהוי האתר נכשל. נסה שוב." : "Identification failed. Please try again.");
  }
};

export const fetchLandmarkDetails = async (landmark: LandmarkInfo, lang: Language): Promise<LandmarkDetails> => {
  const ai = getAIClient();
  const langText = lang === 'he' ? 'Hebrew' : 'English';
  const prompt = `Provide a detailed historical context and visitor information for ${landmark.name} in ${landmark.city}. 
  The response MUST be in ${langText}. Use Google Search for verified facts.`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }]
      }
    });

    const searchOutput = response.text || "";
    
    const sources: Array<{ title: string; uri: string }> = [];
    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    groundingChunks.forEach((chunk: any) => {
      if (chunk.web) {
        sources.push({ title: chunk.web.title, uri: chunk.web.uri });
      }
    });

    const structurer = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Transform the following ${langText} information into structured JSON with "history" (paragraph), "interestingFacts" (array of 3-5 strings), and "visitorInfo" (paragraph). 
      Ensure the language of the output remains ${langText}:\n\n${searchOutput}`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            history: { type: Type.STRING },
            interestingFacts: { type: Type.ARRAY, items: { type: Type.STRING } },
            visitorInfo: { type: Type.STRING }
          },
          required: ['history', 'interestingFacts', 'visitorInfo']
        }
      }
    });

    const structuredResult = JSON.parse(structurer.text || "{}");
    return { ...structuredResult, sources };
  } catch (e: any) {
    console.error("Search Grounding Error:", e);
    throw new Error(lang === 'he' ? "נכשלנו בהבאת היסטוריה." : "Failed to fetch historical data.");
  }
};

export const generateAudioNarrative = async (text: string, lang: Language): Promise<string> => {
  const ai = getAIClient();
  const instruction = lang === 'he' ? 'הקרא את המידע בצורה ברורה ומרתקת בעברית:' : 'Narrate this history clearly and engagingly:';
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: `${instruction} ${text.substring(0, 1000)}` }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: lang === 'he' ? 'Puck' : 'Kore' },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) throw new Error("No audio generated.");
    return base64Audio;
  } catch (e: any) {
    console.error("TTS Error:", e);
    throw new Error("Narration service unavailable.");
  }
};

export const decodePCM = async (base64Data: string, audioCtx: AudioContext): Promise<AudioBuffer> => {
  const binaryString = atob(base64Data);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  const dataInt16 = new Int16Array(bytes.buffer);
  const buffer = audioCtx.createBuffer(1, dataInt16.length, 24000);
  const channelData = buffer.getChannelData(0);
  for (let i = 0; i < dataInt16.length; i++) {
    channelData[i] = dataInt16[i] / 32768.0;
  }
  return buffer;
};
