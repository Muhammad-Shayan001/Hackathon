import React, { useState, useEffect } from 'react';
import { 
  Users, 
  Calendar, 
  TrendingUp, 
  DollarSign, 
  Activity,
  ArrowUpRight,
  ArrowDownRight
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';
import { motion } from 'framer-motion';
import { geminiService } from '../services/geminiService';

const data = [
  { name: 'Jan', appointments: 40, revenue: 2400 },
  { name: 'Feb', appointments: 30, revenue: 1398 },
  { name: 'Mar', appointments: 20, revenue: 9800 },
  { name: 'Apr', appointments: 27, revenue: 3908 },
  { name: 'May', appointments: 18, revenue: 4800 },
  { name: 'Jun', appointments: 23, revenue: 3800 },
];

export default function AdminDashboard() {
  const [stats, setStats] = useState<any>(null);
  const [predictive, setPredictive] = useState<any>(null);
  const [isUpgrading, setIsUpgrading] = useState(false);

  useEffect(() => {
    fetch('/api/stats/admin')
      .then(res => res.json())
      .then(data => {
        setStats(data);
        // Fetch predictive analytics if pro
        if (data.totalAppointments > 0) {
          geminiService.getPredictiveAnalytics(data).then(setPredictive);
        }
      });
  }, []);

  const handleUpgrade = async () => {
    setIsUpgrading(true);
    const res = await fetch('/api/clinics/upgrade', { method: 'PATCH' });
    if (res.ok) {
      window.location.reload();
    }
    setIsUpgrading(false);
  };

  if (!stats) return <div className="p-8">Loading stats...</div>;

  const cards = [
    { label: 'Total Patients', value: stats.totalPatients, icon: Users, color: 'blue', trend: '+12%' },
    { label: 'Total Doctors', value: stats.totalDoctors, icon: Activity, color: 'emerald', trend: '+2' },
    { label: 'Appointments', value: stats.totalAppointments, icon: Calendar, color: 'violet', trend: '+18%' },
    { label: 'Revenue', value: `$${stats.revenue.toLocaleString()}`, icon: DollarSign, color: 'amber', trend: '+5%' },
  ];

  return (
    <div className="p-8 space-y-8">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">SaaS Admin Console</h1>
          <p className="text-slate-500 mt-1">Global performance and subscription management.</p>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={handleUpgrade}
            disabled={isUpgrading}
            className="px-6 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-bold hover:bg-slate-800 transition-all shadow-lg shadow-slate-200 disabled:opacity-50"
          >
            {isUpgrading ? 'Upgrading...' : 'Upgrade to Enterprise'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {cards.map((card, i) => (
          <motion.div
            key={card.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm card-hover"
          >
            <div className="flex justify-between items-start mb-4">
              <div className={`p-3 rounded-2xl bg-${card.color}-50 text-${card.color}-600`}>
                <card.icon size={24} />
              </div>
              <div className="flex items-center gap-1 text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-lg">
                <TrendingUp size={12} />
                {card.trend}
              </div>
            </div>
            <p className="text-slate-500 text-sm font-medium">{card.label}</p>
            <h3 className="text-2xl font-extrabold text-slate-900 mt-1">{card.value}</h3>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm"
          >
            <div className="flex justify-between items-center mb-8">
              <h3 className="text-lg font-bold text-slate-800">Clinic Growth</h3>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-medical-500"></div>
                  <span className="text-xs font-bold text-slate-500">Appointments</span>
                </div>
              </div>
            </div>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data}>
                  <defs>
                    <linearGradient id="colorApp" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} />
                  <Tooltip 
                    contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                  />
                  <Area type="monotone" dataKey="appointments" stroke="#0ea5e9" strokeWidth={3} fillOpacity={1} fill="url(#colorApp)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </motion.div>
        </div>

        <div className="space-y-6">
          <div className="bg-slate-900 text-white p-8 rounded-[32px] shadow-xl relative overflow-hidden">
            <div className="relative z-10">
              <h3 className="text-xl font-bold mb-2">Subscription Mix</h3>
              <p className="text-slate-400 text-sm mb-6">Active plans across all clinics.</p>
              
              <div className="space-y-4">
                <div className="flex justify-between items-end">
                  <span className="text-sm font-medium text-slate-300">Pro Plan</span>
                  <span className="text-lg font-bold">{stats.planStats.pro}</span>
                </div>
                <div className="w-full bg-white/10 h-2 rounded-full overflow-hidden">
                  <div className="bg-medical-400 h-full" style={{ width: '78%' }}></div>
                </div>
                
                <div className="flex justify-between items-end mt-6">
                  <span className="text-sm font-medium text-slate-300">Free Plan</span>
                  <span className="text-lg font-bold">{stats.planStats.free}</span>
                </div>
                <div className="w-full bg-white/10 h-2 rounded-full overflow-hidden">
                  <div className="bg-slate-600 h-full" style={{ width: '22%' }}></div>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
            <h3 className="font-bold text-slate-800 mb-4">AI Predictive Insights</h3>
            {predictive ? (
              <div className="space-y-4">
                <div className="p-4 bg-medical-50 rounded-2xl border border-medical-100">
                  <p className="text-[10px] font-bold text-medical-600 uppercase mb-1">Disease Trend</p>
                  <p className="text-sm font-bold text-slate-800">{predictive.diseaseTrends[0]}</p>
                </div>
                <div className="p-4 bg-slate-50 rounded-2xl">
                  <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Load Forecast</p>
                  <p className="text-sm text-slate-700">{predictive.patientLoadForecast}</p>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-slate-400 text-sm italic">
                <Activity size={16} className="animate-pulse" />
                Generating AI insights...
              </div>
            )}
          </div>

          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
            <h3 className="font-bold text-slate-800 mb-4">AI Feature Usage</h3>
            <div className="space-y-3">
              {['Symptom Checker', 'Prescription Explainer', 'Risk Detection'].map(feature => (
                <div key={feature} className="flex justify-between items-center p-3 bg-slate-50 rounded-xl">
                  <span className="text-sm font-medium text-slate-600">{feature}</span>
                  <span className="text-xs font-bold text-medical-600 bg-medical-50 px-2 py-0.5 rounded-full">Active</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
