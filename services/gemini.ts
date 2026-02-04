import { GoogleGenAI, Type } from "@google/genai";
import { AIActionType, NovelNode, NodeType } from "../types";

const getSystemInstruction = (action: AIActionType) => {
  switch (action) {
    case AIActionType.GENERATE_STRUCTURE:
      return "Bạn là một kiến trúc sư tiểu thuyết chuyên nghiệp. Nhiệm vụ của bạn là xây dựng cấu trúc cốt truyện chặt chẽ, logic và hấp dẫn.";
    case AIActionType.WRITE_CONTENT:
      return "Bạn là một nhà văn đại tài với khả năng ngôn ngữ phong phú, sâu sắc. Bạn chuyên viết nội dung tiểu thuyết chi tiết, giàu cảm xúc và hình ảnh.";
    case AIActionType.SUMMARIZE:
      return "Bạn là chuyên gia phân tích văn học. Bạn có khả năng tóm tắt cốt truyện súc tích, nắm bắt trọng tâm cực tốt.";
    default:
      return "Bạn là trợ lý AI chuyên nghiệp hỗ trợ viết tiểu thuyết.";
  }
};

export const callGemini = async (
  action: AIActionType,
  prompt: string,
  modelName: string = 'gemini-3-flash-preview'
): Promise<string> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    // Select model based on complexity if not specified, but for now we stick to user request mapping
    // User requested specific logic but we simplify to flash/pro mapping
    // Using flash for speed in UI, Pro for heavy writing if requested. 
    // Defaulting to gemini-3-flash-preview for responsiveness.
    const effectiveModel = modelName.includes('pro') ? 'gemini-3-pro-preview' : 'gemini-3-flash-preview';

    const response = await ai.models.generateContent({
      model: effectiveModel,
      contents: prompt,
      config: {
        systemInstruction: getSystemInstruction(action),
        // For structure generation and strict JSON tasks, we might want lower temperature
        temperature: action === AIActionType.GENERATE_STRUCTURE ? 0.3 : 0.8,
      }
    });

    return response.text || "";
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
};

export const generateStructureJSON = async (topic: string): Promise<any> => {
  const prompt = `
  Hãy đóng vai một Kiến Trúc Sư Cốt Truyện. Tôi có ý tưởng: "${topic}".
  Hãy tạo ra cấu trúc cây cho tiểu thuyết này theo định dạng JSON.
  Cấp bậc bắt buộc: PART (Phần) -> CHAPTER (Chương).
  Output JSON format:
  {
    "title": "Tên tác phẩm",
    "summary": "Tóm tắt nội dung chính",
    "parts": [
      {
        "title": "Tên Phần",
        "summary": "Tóm tắt phần",
        "chapters": [
          {
            "title": "Tên Chương",
            "summary": "Tóm tắt chương"
          }
        ]
      }
    ]
  }
  Chỉ trả về JSON hợp lệ, không thêm text dẫn nhập.
  `;

  const txt = await callGemini(AIActionType.GENERATE_STRUCTURE, prompt, 'gemini-3-flash-preview');
  // Clean markdown code blocks if present
  const jsonStr = txt.replace(/```json/g, '').replace(/```/g, '').trim();
  return JSON.parse(jsonStr);
};