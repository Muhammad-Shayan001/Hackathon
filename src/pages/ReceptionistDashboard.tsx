import React, { useState, useEffect } from 'react';
import { 
  Users, 
  UserPlus, 
  Calendar, 
  Search, 
  MoreVertical,
  Phone,
  Clock
} from 'lucide-react';
import { motion } from 'framer-motion';
import { Patient, Appointment } from '../types';

export default function ReceptionistDashboard() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [showAddPatient, setShowAddPatient] = useState(false);
  const [newPatient, setNewPatient] = useState({ name: '', age: '', gender: 'Male', contact: '' });

  useEffect(() => {
    fetch('/api/patients').then(res => res.json()).then(setPatients);
    fetch('/api/appointments').then(res => res.json()).then(setAppointments);
  }, []);

  const handleAddPatient = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/patients', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...newPatient, created_by: 1 }) // Mock admin id
    });
    if (res.ok) {
      const added = await res.json();
      const patientToAdd: Patient = {
        id: added.id,
        name: newPatient.name,
        age: Number(newPatient.age),
        gender: newPatient.gender,
        contact: newPatient.contact,
        clinic_id: 1, // Mock
        created_by: 1, // Mock
        created_at: new Date().toISOString()
      };
      setPatients(prev => [...prev, patientToAdd]);
      setShowAddPatient(false);
      setNewPatient({ name: '', age: '', gender: 'Male', contact: '' });
    }
  };

  return (
    <div className="p-8 space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">Reception Desk</h1>
          <p className="text-slate-500 mt-1">Manage patient registrations and appointments.</p>
        </div>
        <button 
          onClick={() => setShowAddPatient(true)}
          className="flex items-center gap-2 px-6 py-3 bg-medical-600 text-white rounded-2xl font-bold hover:bg-medical-700 transition-all shadow-lg shadow-medical-100"
        >
          <UserPlus size={20} />
          Register Patient
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Recent Patients */}
        <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-50 flex justify-between items-center">
            <h3 className="font-bold text-slate-800">Recent Patients</h3>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <input 
                type="text" 
                placeholder="Search..." 
                className="pl-9 pr-4 py-1.5 bg-slate-50 border-none rounded-xl text-xs focus:ring-1 focus:ring-medical-500 outline-none w-48"
              />
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-50/50 text-slate-400 text-[10px] uppercase font-bold tracking-wider">
                  <th className="px-6 py-4">Name</th>
                  <th className="px-6 py-4">Age/Gender</th>
                  <th className="px-6 py-4">Contact</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {patients.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-4">
                      <p className="font-bold text-slate-800 text-sm">{p.name}</p>
                      <p className="text-[10px] text-slate-400">ID: #{p.id}</p>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600">
                      {p.age}y / {p.gender}
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600 flex items-center gap-1">
                      <Phone size={14} className="text-slate-400" />
                      {p.contact}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button className="p-2 hover:bg-white rounded-lg transition-colors text-slate-400">
                        <MoreVertical size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Upcoming Appointments */}
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-6 space-y-6">
          <h3 className="font-bold text-slate-800 flex items-center gap-2">
            <Clock size={20} className="text-medical-500" />
            Upcoming
          </h3>
          <div className="space-y-4">
            {appointments.map((apt) => (
              <div key={apt.id} className="flex gap-4 items-start p-3 hover:bg-slate-50 rounded-2xl transition-colors">
                <div className="w-10 h-10 rounded-xl bg-medical-50 flex flex-col items-center justify-center text-medical-600">
                  <span className="text-[10px] font-bold uppercase">Jun</span>
                  <span className="text-sm font-extrabold leading-none">12</span>
                </div>
                <div className="flex-1">
                  <p className="text-sm font-bold text-slate-800">{apt.patient_name}</p>
                  <p className="text-xs text-slate-500">Dr. {apt.doctor_name}</p>
                </div>
                <div className={`w-2 h-2 rounded-full mt-2 ${
                  apt.status === 'confirmed' ? 'bg-emerald-500' : 'bg-amber-500'
                }`}></div>
              </div>
            ))}
          </div>
          <button className="w-full py-3 border-2 border-dashed border-slate-200 rounded-2xl text-slate-400 text-sm font-bold hover:border-medical-200 hover:text-medical-500 transition-all">
            + Book Appointment
          </button>
        </div>
      </div>

      {/* Add Patient Modal */}
      {showAddPatient && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[100] flex items-center justify-center p-6">
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-[32px] w-full max-w-md p-8 shadow-2xl"
          >
            <h2 className="text-2xl font-bold text-slate-900 mb-6">Register New Patient</h2>
            <form onSubmit={handleAddPatient} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase ml-1">Full Name</label>
                <input 
                  required
                  value={newPatient.name}
                  onChange={e => setNewPatient({...newPatient, name: e.target.value})}
                  className="w-full px-4 py-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-medical-500 outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase ml-1">Age</label>
                  <input 
                    type="number"
                    required
                    value={newPatient.age}
                    onChange={e => setNewPatient({...newPatient, age: e.target.value})}
                    className="w-full px-4 py-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-medical-500 outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase ml-1">Gender</label>
                  <select 
                    value={newPatient.gender}
                    onChange={e => setNewPatient({...newPatient, gender: e.target.value})}
                    className="w-full px-4 py-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-medical-500 outline-none"
                  >
                    <option>Male</option>
                    <option>Female</option>
                    <option>Other</option>
                  </select>
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase ml-1">Contact Number</label>
                <input 
                  required
                  value={newPatient.contact}
                  onChange={e => setNewPatient({...newPatient, contact: e.target.value})}
                  className="w-full px-4 py-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-medical-500 outline-none"
                />
              </div>
              <div className="flex gap-3 mt-8">
                <button 
                  type="button"
                  onClick={() => setShowAddPatient(false)}
                  className="flex-1 py-3 bg-slate-100 text-slate-600 rounded-xl font-bold hover:bg-slate-200 transition-colors"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="flex-1 py-3 bg-medical-600 text-white rounded-xl font-bold hover:bg-medical-700 transition-colors shadow-lg shadow-medical-100"
                >
                  Register
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}
