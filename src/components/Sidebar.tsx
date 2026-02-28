import React from 'react';
import { 
  LayoutDashboard, 
  Users, 
  Calendar, 
  FileText, 
  Settings, 
  LogOut, 
  Activity,
  UserCircle,
  Stethoscope
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { Role } from '../types';
import { motion } from 'framer-motion';

const menuItems: Record<Role, any[]> = {
  admin: [
    { icon: LayoutDashboard, label: 'Dashboard', id: 'dashboard' },
    { icon: Stethoscope, label: 'Doctors', id: 'doctors' },
    { icon: Users, label: 'Receptionists', id: 'receptionists' },
    { icon: Activity, label: 'Analytics', id: 'analytics' },
    { icon: Settings, label: 'Subscriptions', id: 'subscriptions' },
  ],
  doctor: [
    { icon: LayoutDashboard, label: 'Dashboard', id: 'dashboard' },
    { icon: Calendar, label: 'Appointments', id: 'appointments' },
    { icon: Users, label: 'Patients', id: 'patients' },
    { icon: FileText, label: 'Prescriptions', id: 'prescriptions' },
    { icon: Activity, label: 'My Stats', id: 'stats' },
  ],
  receptionist: [
    { icon: LayoutDashboard, label: 'Dashboard', id: 'dashboard' },
    { icon: Users, label: 'Patients', id: 'patients' },
    { icon: Calendar, label: 'Schedule', id: 'schedule' },
  ],
  patient: [
    { icon: UserCircle, label: 'Profile', id: 'profile' },
    { icon: Calendar, label: 'My Appointments', id: 'appointments' },
    { icon: FileText, label: 'Prescriptions', id: 'prescriptions' },
  ],
};

export default function Sidebar({ activeTab, setActiveTab }: { activeTab: string, setActiveTab: (id: string) => void }) {
  const { user, logout } = useAuth();
  if (!user) return null;

  const items = menuItems[user.role];

  return (
    <div className="w-64 h-screen bg-white border-r border-slate-200 flex flex-col fixed left-0 top-0 z-50">
      <div className="p-6 flex items-center gap-3">
        <div className="w-10 h-10 bg-medical-500 rounded-xl flex items-center justify-center text-white shadow-lg shadow-medical-200">
          <Activity size={24} />
        </div>
        <span className="text-xl font-extrabold text-slate-800 tracking-tight">MediFlow AI</span>
      </div>

      <nav className="flex-1 px-4 space-y-1 mt-4">
        {items.map((item) => (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id)}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${
              activeTab === item.id
                ? 'bg-medical-50 text-medical-600 font-semibold'
                : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
            }`}
          >
            <item.icon size={20} />
            {item.label}
          </button>
        ))}
      </nav>

      <div className="p-4 border-t border-slate-100">
        <div className="bg-slate-50 rounded-2xl p-4 mb-4">
          <div className="flex items-center gap-3 mb-1">
            <div className="w-8 h-8 rounded-full bg-medical-100 flex items-center justify-center text-medical-600 font-bold text-xs">
              {user.name.charAt(0)}
            </div>
            <div className="overflow-hidden">
              <p className="text-sm font-bold text-slate-800 truncate">{user.name}</p>
              <p className="text-xs text-slate-500 capitalize">{user.role}</p>
            </div>
          </div>
          {user.subscription_plan === 'pro' && (
            <div className="mt-2 text-[10px] font-bold uppercase tracking-wider text-medical-600 bg-medical-100 px-2 py-0.5 rounded-full inline-block">
              PRO PLAN
            </div>
          )}
        </div>
        <button
          onClick={logout}
          className="w-full flex items-center gap-3 px-4 py-3 text-red-500 hover:bg-red-50 rounded-xl transition-colors font-medium"
        >
          <LogOut size={20} />
          Logout
        </button>
      </div>
    </div>
  );
}
