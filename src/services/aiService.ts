import { GoogleGenAI } from "@google/genai";

export interface Message {
  id: string;
  role: 'user' | 'model';
  content: string;
  type: 'text' | 'image' | 'video' | 'file';
  timestamp: number;
  attachments?: string[];
  imageUrl?: string;
  videoUrl?: string;
}

export const AI_MODELS = {
  TEXT: 'gemini-3-flash-preview',
  VISION: 'gemini-2.5-flash-image',
  IMAGE: 'gemini-2.5-flash-image',
  VIDEO: 'veo-3.1-lite-generate-preview'
};

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function generateAIResponse(prompt: string, history: Message[], attachments?: { data: string, mimeType: string }[]) {
  try {
    const contents: any[] = [];
    
    // Add history
    history.forEach(msg => {
      contents.push({
        role: msg.role === 'user' ? 'user' : 'model',
        parts: [{ text: msg.content }]
      });
    });

    // Add current prompt
    const currentParts: any[] = [{ text: prompt }];
    if (attachments) {
      attachments.forEach(att => {
        currentParts.push({
          inlineData: {
            data: att.data.split(',')[1] || att.data,
            mimeType: att.mimeType
          }
        });
      });
    }

    contents.push({
      role: 'user',
      parts: currentParts
    });

    // Decide which model to use based on prompt keywords for generation
    const lowerPrompt = prompt.toLowerCase();
    
    if (lowerPrompt.includes('video yarat') || lowerPrompt.includes('generate video') || lowerPrompt.includes('video tayyorla')) {
      try {
        const operation = await ai.models.generateVideos({
          model: AI_MODELS.VIDEO,
          prompt,
          config: {
            numberOfVideos: 1,
            resolution: '720p',
            aspectRatio: '16:9'
          }
        });
        
        // Wait for video generation (simulation for simple UI, since it takes minutes)
        // In a real app, you'd poll the operation status
        return {
          text: "Video yaratish boshlandi. Bu bir necha daqiqa olishi mumkin. [Video Generation Started]",
          videoOperation: operation
        };
      } catch (err) {
        console.error("Video Generation Error:", err);
      }
    }

    if (lowerPrompt.includes('rasm yarat') || lowerPrompt.includes('image') || lowerPrompt.includes('rasm chiz')) {
      const response = await ai.models.generateContent({
        model: AI_MODELS.IMAGE,
        contents: [{ role: 'user', parts: currentParts }],
        config: {
          imageConfig: { aspectRatio: "1:1" }
        }
      });
      
      let imageUrl = '';
      let responseText = '';
      
      for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
          imageUrl = `data:image/png;base64,${part.inlineData.data}`;
        } else if (part.text) {
          responseText += part.text;
        }
      }
      
      return {
        text: responseText || "Mana siz so'ragan rasm:",
        imageUrl
      };
    }

    const response = await ai.models.generateContent({
      model: AI_MODELS.TEXT,
      contents,
      config: {
        systemInstruction: "Siz o'zbek tilida so'zlashuvchi universal AI asistentsiz. Foydalanuvchiga matnlar yaratishda, rasmlar chizishda va videolarni tahlil qilishda yordam berasiz. Javoblaringiz doimo aniq va foydali bo'lsin.",
      }
    });

    return {
      text: response.text,
      parts: response.candidates?.[0]?.content?.parts || []
    };
  } catch (error) {
    console.error("AI Error:", error);
    throw error;
  }
}
