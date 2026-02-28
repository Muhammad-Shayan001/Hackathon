import React, { useState, useEffect } from 'react';
import { 
  Calendar, 
  Users, 
  FileText, 
  Search, 
  Plus,
  Clock,
  CheckCircle2,
  AlertCircle,
  BrainCircuit
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Appointment, Patient } from '../types';
import { geminiService } from '../services/geminiService';

import { jsPDF } from 'jspdf';
import 'jspdf-autotable';

export default function DoctorDashboard() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);
  const [diagnosis, setDiagnosis] = useState('');
  const [symptoms, setSymptoms] = useState('');
  const [aiResult, setAiResult] = useState<any>(null);
  const [riskData, setRiskData] = useState<any>(null);
  const [isAiLoading, setIsAiLoading] = useState(false);

  useEffect(() => {
    fetch('/api/appointments')
      .then(res => res.json())
      .then(setAppointments);
  }, []);

  const handleAiCheck = async () => {
    if (!symptoms) return;
    setIsAiLoading(true);
    const result = await geminiService.checkSymptoms({
      symptoms,
      age: 30,
      gender: 'Male',
      history: 'None'
    });
    setAiResult(result);
    
    // Also check for risk patterns
    const risk = await geminiService.detectRiskPatterns([{ symptoms, date: new Date().toISOString() }]);
    setRiskData(risk);
    
    // Save to database
    if (result && selectedAppointment) {
      await fetch('/api/diagnosis_logs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patient_id: selectedAppointment.patient_id,
          symptoms,
          ai_response: { ...result, riskPatterns: risk },
          risk_level: result.riskLevel
        })
      });
    }
    
    setIsAiLoading(false);
  };

  const generatePDF = () => {
    if (!selectedAppointment) return;
    const doc = new jsPDF();
    
    doc.setFontSize(22);
    doc.text("MediFlow AI Prescription", 105, 20, { align: "center" });
    
    doc.setFontSize(12);
    doc.text(`Patient: ${selectedAppointment.patient_name}`, 20, 40);
    doc.text(`Doctor: Dr. Smith`, 20, 50);
    doc.text(`Date: ${new Date().toLocaleDateString()}`, 20, 60);
    
    doc.text("Diagnosis & Instructions:", 20, 80);
    doc.setFont("helvetica", "italic");
    doc.text(diagnosis || "No specific instructions provided.", 20, 90, { maxWidth: 170 });
    
    if (aiResult) {
      doc.setFont("helvetica", "bold");
      doc.text("AI Insights:", 20, 130);
      doc.setFont("helvetica", "normal");
      doc.text(`Risk Level: ${aiResult.riskLevel}`, 20, 140);
      doc.text(`Advice: ${aiResult.advice}`, 20, 150, { maxWidth: 170 });
    }
    
    doc.save(`Prescription_${selectedAppointment.patient_name}.pdf`);
  };

  const updateStatus = async (id: number, status: string) => {
    await fetch(`/api/appointments/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status })
    });
    setAppointments(prev => prev.map(a => a.id === id ? { ...a, status: status as any } : a));
  };

  const filteredAppointments = appointments.filter(apt => 
    apt.patient_name?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="p-8 space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">Doctor's Console</h1>
          <p className="text-slate-500 mt-1">Manage your patients and diagnostic tools.</p>
        </div>
        <div className="flex gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="text" 
              placeholder="Search patients..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-2xl text-sm focus:ring-2 focus:ring-medical-500 focus:border-transparent outline-none w-64 shadow-sm"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Appointments List */}
        <div className="lg:col-span-1 space-y-4">
          <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <Clock size={20} className="text-medical-500" />
            Today's Schedule
          </h3>
          <div className="space-y-3">
            {filteredAppointments.map((apt) => (
              <motion.div
                key={apt.id}
                onClick={() => setSelectedAppointment(apt)}
                className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                  selectedAppointment?.id === apt.id 
                    ? 'bg-medical-50 border-medical-200 shadow-md' 
                    : 'bg-white border-slate-100 hover:border-medical-100 shadow-sm'
                }`}
              >
                <div className="flex justify-between items-start mb-2">
                  <p className="font-bold text-slate-800">{apt.patient_name}</p>
                  <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                    apt.status === 'completed' ? 'bg-emerald-100 text-emerald-600' :
                    apt.status === 'confirmed' ? 'bg-blue-100 text-blue-600' :
                    'bg-amber-100 text-amber-600'
                  }`}>
                    {apt.status}
                  </span>
                </div>
                <p className="text-xs text-slate-500 flex items-center gap-1">
                  <Calendar size={12} />
                  {apt.date}
                </p>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Diagnostic Area */}
        <div className="lg:col-span-2 space-y-6">
          {selectedAppointment ? (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm space-y-6"
            >
              <div className="flex justify-between items-center border-b border-slate-50 pb-6">
                <div>
                  <h2 className="text-2xl font-bold text-slate-900">{selectedAppointment.patient_name}</h2>
                  <p className="text-sm text-slate-500">Appointment ID: #{selectedAppointment.id}</p>
                </div>
                <div className="flex gap-2">
                  <button 
                    onClick={generatePDF}
                    className="px-4 py-2 bg-slate-100 text-slate-700 rounded-xl text-sm font-bold hover:bg-slate-200 transition-colors"
                  >
                    Generate PDF
                  </button>
                  <button 
                    onClick={() => updateStatus(selectedAppointment.id, 'completed')}
                    className="px-4 py-2 bg-emerald-500 text-white rounded-xl text-sm font-bold hover:bg-emerald-600 transition-colors"
                  >
                    Mark Completed
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-4">
                  <label className="text-sm font-bold text-slate-700 flex items-center gap-2">
                    <BrainCircuit size={18} className="text-medical-500" />
                    AI Symptom Checker
                  </label>
                  <textarea 
                    value={symptoms}
                    onChange={(e) => setSymptoms(e.target.value)}
                    placeholder="Enter patient symptoms for AI analysis..."
                    className="w-full h-32 p-4 bg-slate-50 border-none rounded-2xl text-sm focus:ring-2 focus:ring-medical-500 outline-none resize-none"
                  />
                  <button 
                    onClick={handleAiCheck}
                    disabled={isAiLoading || !symptoms}
                    className="w-full py-3 bg-medical-600 text-white rounded-2xl font-bold hover:bg-medical-700 transition-all disabled:opacity-50 flex items-center justify-center gap-2 shadow-lg shadow-medical-100"
                  >
                    {isAiLoading ? 'Analyzing...' : 'Run AI Diagnosis'}
                  </button>

                  <AnimatePresence>
                    {aiResult && (
                      <motion.div 
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        className="p-5 bg-medical-50 rounded-2xl border border-medical-100 space-y-3"
                      >
                        <div className="flex justify-between items-center">
                          <span className="text-xs font-bold text-medical-600 uppercase tracking-wider">AI Insight</span>
                          <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                            aiResult.riskLevel === 'High' ? 'bg-red-100 text-red-600' : 'bg-amber-100 text-amber-600'
                          }`}>
                            Risk: {aiResult.riskLevel}
                          </span>
                        </div>
                        {riskData?.riskFlag && (
                          <div className="p-3 bg-red-50 border border-red-100 rounded-xl text-xs text-red-600 font-bold flex items-center gap-2">
                            <AlertCircle size={14} />
                            Risk Pattern Detected: {riskData.patterns[0]}
                          </div>
                        )}
                        <div>
                          <p className="text-xs font-bold text-slate-500 mb-1">Possible Conditions:</p>
                          <div className="flex flex-wrap gap-1">
                            {aiResult.possibleConditions.map((c: string) => (
                              <span key={c} className="text-[10px] bg-white px-2 py-0.5 rounded-md border border-medical-100 text-medical-700 font-medium">{c}</span>
                            ))}
                          </div>
                        </div>
                        <p className="text-sm text-slate-700 leading-relaxed italic">"{aiResult.advice}"</p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                <div className="space-y-4">
                  <label className="text-sm font-bold text-slate-700 flex items-center gap-2">
                    <FileText size={18} className="text-medical-500" />
                    Prescription & Notes
                  </label>
                  <textarea 
                    value={diagnosis}
                    onChange={(e) => setDiagnosis(e.target.value)}
                    placeholder="Write final diagnosis and prescription..."
                    className="w-full h-64 p-4 bg-slate-50 border-none rounded-2xl text-sm focus:ring-2 focus:ring-medical-500 outline-none resize-none"
                  />
                  <button className="w-full py-3 bg-slate-900 text-white rounded-2xl font-bold hover:bg-slate-800 transition-all shadow-lg shadow-slate-200">
                    Save Prescription
                  </button>
                </div>
              </div>
            </motion.div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-slate-400 bg-white rounded-3xl border border-dashed border-slate-200 p-12">
              <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
                <Users size={32} />
              </div>
              <p className="font-bold">Select a patient to start diagnosis</p>
              <p className="text-sm">Patient records and AI tools will appear here.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
