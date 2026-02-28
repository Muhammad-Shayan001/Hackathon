import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export const geminiService = {
  async checkSymptoms(data: { symptoms: string; age: number; gender: string; history: string }) {
    try {
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `As a medical assistant, analyze these symptoms:
        Symptoms: ${data.symptoms}
        Patient: ${data.age} year old ${data.gender}
        Medical History: ${data.history}
        
        Provide a JSON response with:
        - possibleConditions: string[]
        - riskLevel: "Low" | "Medium" | "High"
        - suggestedTests: string[]
        - advice: string`,
        config: {
          responseMimeType: "application/json"
        }
      });
      return JSON.parse(response.text || "{}");
    } catch (error) {
      console.error("AI Error:", error);
      return null;
    }
  },

  async explainPrescription(prescription: string) {
    try {
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Explain this prescription in simple terms for a patient:
        ${prescription}
        
        Provide the response in Markdown format with:
        - A simple explanation
        - Lifestyle recommendations
        - Preventive advice
        - A brief Urdu translation (simple and clear)`
      });
      return response.text;
    } catch (error) {
      console.error("AI Error:", error);
      return "AI explanation unavailable at the moment.";
    }
  },

  async detectRiskPatterns(history: any[]) {
    try {
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Analyze this patient history for risk patterns (repeated infections, chronic symptoms):
        ${JSON.stringify(history)}
        
        Return JSON:
        - riskFlag: boolean
        - severity: "Low" | "Medium" | "High"
        - patterns: string[]
        - suggestedReview: string`,
        config: { responseMimeType: "application/json" }
      });
      return JSON.parse(response.text || "{}");
    } catch (error) {
      return { riskFlag: false, severity: "Low", patterns: [], suggestedReview: "Standard review" };
    }
  },

  async getPredictiveAnalytics(data: any) {
    try {
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Based on this clinic data, provide predictive analytics:
        ${JSON.stringify(data)}
        
        Return JSON:
        - diseaseTrends: string[]
        - patientLoadForecast: string
        - performanceInsights: string[]`,
        config: { responseMimeType: "application/json" }
      });
      return JSON.parse(response.text || "{}");
    } catch (error) {
      return null;
    }
  }
};
