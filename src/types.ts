export type Role = 'admin' | 'doctor' | 'receptionist' | 'patient';

export interface User {
  id: number;
  clinic_id: number;
  name: string;
  email: string;
  role: Role;
  subscription_plan: 'free' | 'pro';
  is_active: boolean;
}

export interface Patient {
  id: number;
  clinic_id: number;
  name: string;
  age: number;
  gender: string;
  contact: string;
  medical_flags?: string[]; // Parsed from JSON
  created_by: number;
  created_at: string;
}

export interface Appointment {
  id: number;
  clinic_id: number;
  patient_id: number;
  patient_name?: string;
  doctor_id: number;
  doctor_name?: string;
  date: string;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  notes: string;
  created_at: string;
}

export interface Prescription {
  id: number;
  clinic_id: number;
  patient_id: number;
  doctor_id: number;
  doctor_name?: string;
  appointment_id: number;
  medicines: string; // JSON string
  instructions: string;
  ai_explanation?: string;
  pdf_url?: string;
  created_at: string;
}
