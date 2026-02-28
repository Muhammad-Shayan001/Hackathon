import React, { useState, useEffect } from 'react';
import { 
  Calendar, 
  FileText, 
  Activity, 
  Download,
  Brain,
  Clock
} from 'lucide-react';
import { motion } from 'framer-motion';
import { Prescription, Appointment } from '../types';
import { geminiService } from '../services/geminiService';
import ReactMarkdown from 'react-markdown';

import { jsPDF } from 'jspdf';
import 'jspdf-autotable';

export default function PatientDashboard() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [aiLogs, setAiLogs] = useState<any[]>([]);
  const [aiExplanation, setAiExplanation] = useState<string | null>(null);
  const [isExplaining, setIsExplaining] = useState(false);

  useEffect(() => {
    // Mock patient ID 4 (John Patient)
    fetch('/api/appointments').then(res => res.json()).then(data => {
      setAppointments(data.filter((a: any) => a.patient_id === 4));
    });
    fetch('/api/prescriptions/4').then(res => res.json()).then(setPrescriptions);
    fetch('/api/diagnosis_logs/4').then(res => res.json()).then(setAiLogs);
  }, []);

  const downloadPDF = (p: Prescription) => {
    const doc = new jsPDF();
    doc.setFontSize(22);
    doc.text("MediFlow AI Prescription", 105, 20, { align: "center" });
    doc.setFontSize(12);
    doc.text(`Doctor: Dr. ${p.doctor_name}`, 20, 40);
    doc.text(`Date: ${new Date(p.created_at).toLocaleDateString()}`, 20, 50);
    doc.text("Medicines:", 20, 70);
    doc.text(p.medicines, 20, 80, { maxWidth: 170 });
    doc.text("Instructions:", 20, 110);
    doc.text(p.instructions, 20, 120, { maxWidth: 170 });
    doc.save(`Prescription_${p.id}.pdf`);
  };

  const explainPrescription = async (p: Prescription) => {
    setIsExplaining(true);
    const explanation = await geminiService.explainPrescription(p.medicines + "\n" + p.instructions);
    setAiExplanation(explanation);
    setIsExplaining(false);
  };

  return (
    <div className="p-8 space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">My Health Portal</h1>
          <p className="text-slate-500 mt-1">View your medical records and AI insights.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Appointments */}
        <div className="lg:col-span-1 space-y-6">
          <h3 className="font-bold text-slate-800 flex items-center gap-2">
            <Calendar size={20} className="text-medical-500" />
            My Appointments
          </h3>
          <div className="space-y-4">
            {appointments.map((apt) => (
              <div key={apt.id} className="p-5 bg-white rounded-3xl border border-slate-100 shadow-sm">
                <div className="flex justify-between items-start mb-3">
                  <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                    apt.status === 'completed' ? 'bg-emerald-100 text-emerald-600' : 'bg-blue-100 text-blue-600'
                  }`}>
                    {apt.status}
                  </span>
                  <p className="text-xs font-bold text-slate-400">{apt.date}</p>
                </div>
                <p className="font-bold text-slate-800">Dr. {apt.doctor_name}</p>
                <p className="text-xs text-slate-500 mt-1 line-clamp-2">{apt.notes}</p>
              </div>
            ))}
          </div>

          {/* AI Health History */}
          <h3 className="font-bold text-slate-800 flex items-center gap-2 pt-4">
            <Brain size={20} className="text-medical-500" />
            AI Health History
          </h3>
          <div className="space-y-4">
            {aiLogs.length > 0 ? aiLogs.map((log) => {
              const response = JSON.parse(log.ai_response);
              return (
                <div key={log.id} className="p-5 bg-medical-50/50 rounded-3xl border border-medical-100 shadow-sm">
                  <div className="flex justify-between items-start mb-2">
                    <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                      log.risk_level === 'High' ? 'bg-red-100 text-red-600' : 'bg-amber-100 text-amber-600'
                    }`}>
                      Risk: {log.risk_level}
                    </span>
                    <p className="text-[10px] font-bold text-slate-400">{new Date(log.created_at).toLocaleDateString()}</p>
                  </div>
                  <p className="text-xs font-bold text-slate-700 mb-1">Symptoms: {log.symptoms}</p>
                  <div className="flex flex-wrap gap-1 mb-2">
                    {response.possibleConditions?.map((c: string) => (
                      <span key={c} className="text-[9px] bg-white px-1.5 py-0.5 rounded border border-medical-100 text-medical-700">{c}</span>
                    ))}
                  </div>
                  {response.riskPatterns?.riskFlag && (
                    <div className="mb-2 p-2 bg-red-50 rounded-lg border border-red-100">
                      <p className="text-[9px] font-bold text-red-600 uppercase">Risk Pattern Detected</p>
                      <p className="text-[10px] text-red-700">{response.riskPatterns.patterns[0]}</p>
                    </div>
                  )}
                  <p className="text-[11px] text-slate-600 italic">"{response.advice}"</p>
                </div>
              );
            }) : (
              <p className="text-xs text-slate-400 italic">No AI logs found.</p>
            )}
          </div>
        </div>

        {/* Prescriptions */}
        <div className="lg:col-span-2 space-y-6">
          <h3 className="font-bold text-slate-800 flex items-center gap-2">
            <FileText size={20} className="text-medical-500" />
            Prescriptions & History
          </h3>
          <div className="space-y-4">
            {prescriptions.map((p) => (
              <motion.div 
                key={p.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm"
              >
                <div className="flex justify-between items-start mb-6">
                  <div>
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Prescribed by</p>
                    <p className="text-lg font-bold text-slate-800">Dr. {p.doctor_name}</p>
                  </div>
                  <div className="flex gap-2">
                    <button 
                      onClick={() => explainPrescription(p)}
                      className="flex items-center gap-2 px-4 py-2 bg-medical-50 text-medical-600 rounded-xl text-xs font-bold hover:bg-medical-100 transition-colors"
                    >
                      <Brain size={14} />
                      AI Explain
                    </button>
                    <button 
                      onClick={() => downloadPDF(p)}
                      className="p-2 bg-slate-50 text-slate-400 rounded-xl hover:bg-slate-100 transition-colors"
                    >
                      <Download size={18} />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="p-4 bg-slate-50 rounded-2xl">
                    <p className="text-[10px] font-bold text-slate-400 uppercase mb-2">Medicines</p>
                    <p className="text-sm text-slate-700 whitespace-pre-wrap font-medium">{p.medicines}</p>
                  </div>
                  <div className="p-4 bg-slate-50 rounded-2xl">
                    <p className="text-[10px] font-bold text-slate-400 uppercase mb-2">Instructions</p>
                    <p className="text-sm text-slate-700 italic">{p.instructions}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>

          {/* AI Explanation Modal/Area */}
          <AnimatePresence>
            {(isExplaining || aiExplanation) && (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 20 }}
                className="bg-slate-900 text-white p-8 rounded-[32px] shadow-2xl relative overflow-hidden"
              >
                <div className="absolute top-0 right-0 p-8 opacity-10">
                  <Brain size={120} />
                </div>
                <div className="relative z-10">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 bg-medical-500 rounded-xl flex items-center justify-center">
                      <Activity size={20} />
                    </div>
                    <h3 className="text-xl font-bold">AI Health Assistant</h3>
                  </div>
                  
                  {isExplaining ? (
                    <div className="flex items-center gap-3 text-slate-400">
                      <div className="w-2 h-2 bg-medical-500 rounded-full animate-bounce"></div>
                      <div className="w-2 h-2 bg-medical-500 rounded-full animate-bounce [animation-delay:0.2s]"></div>
                      <div className="w-2 h-2 bg-medical-500 rounded-full animate-bounce [animation-delay:0.4s]"></div>
                      <p className="text-sm font-medium">Analyzing your prescription...</p>
                    </div>
                  ) : (
                    <div className="prose prose-invert prose-sm max-w-none">
                      <ReactMarkdown>{aiExplanation!}</ReactMarkdown>
                    </div>
                  )}
                  
                  {!isExplaining && (
                    <button 
                      onClick={() => setAiExplanation(null)}
                      className="mt-8 px-6 py-2 bg-white/10 hover:bg-white/20 rounded-xl text-xs font-bold transition-colors"
                    >
                      Dismiss
                    </button>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

function AnimatePresence({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
