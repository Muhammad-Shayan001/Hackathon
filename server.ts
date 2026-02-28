import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database("clinic.db");

// Initialize Database with enhanced SaaS schema
db.exec(`
  CREATE TABLE IF NOT EXISTS clinics (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    subscription_plan TEXT DEFAULT 'free',
    is_active INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    clinic_id INTEGER,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role TEXT CHECK(role IN ('admin', 'doctor', 'receptionist', 'patient')) NOT NULL,
    is_active INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(clinic_id) REFERENCES clinics(id)
  );

  CREATE TABLE IF NOT EXISTS patients (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    clinic_id INTEGER,
    name TEXT NOT NULL,
    age INTEGER,
    gender TEXT,
    contact TEXT,
    medical_flags TEXT, -- JSON array of strings
    created_by INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(clinic_id) REFERENCES clinics(id),
    FOREIGN KEY(created_by) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS appointments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    clinic_id INTEGER,
    patient_id INTEGER,
    doctor_id INTEGER,
    date TEXT,
    status TEXT DEFAULT 'pending',
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(clinic_id) REFERENCES clinics(id),
    FOREIGN KEY(patient_id) REFERENCES patients(id),
    FOREIGN KEY(doctor_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS prescriptions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    clinic_id INTEGER,
    patient_id INTEGER,
    doctor_id INTEGER,
    appointment_id INTEGER,
    medicines TEXT, -- JSON string
    instructions TEXT,
    ai_explanation TEXT,
    pdf_url TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(clinic_id) REFERENCES clinics(id),
    FOREIGN KEY(patient_id) REFERENCES patients(id),
    FOREIGN KEY(doctor_id) REFERENCES users(id),
    FOREIGN KEY(appointment_id) REFERENCES appointments(id)
  );

  CREATE TABLE IF NOT EXISTS diagnosis_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    clinic_id INTEGER,
    patient_id INTEGER,
    symptoms TEXT,
    ai_response TEXT,
    risk_level TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(clinic_id) REFERENCES clinics(id),
    FOREIGN KEY(patient_id) REFERENCES patients(id)
  );
`);

// Seed initial data
const clinicExists = db.prepare("SELECT * FROM clinics WHERE id = 1").get();
if (!clinicExists) {
  db.prepare("INSERT INTO clinics (name, subscription_plan) VALUES (?, ?)").run("Main Clinic", "pro");
  
  db.prepare("INSERT INTO users (clinic_id, name, email, password, role) VALUES (?, ?, ?, ?, ?)").run(1, "Admin User", "admin@mediflow.com", "admin123", "admin");
  db.prepare("INSERT INTO users (clinic_id, name, email, password, role) VALUES (?, ?, ?, ?, ?)").run(1, "Dr. Smith", "doctor@mediflow.com", "doctor123", "doctor");
  db.prepare("INSERT INTO users (clinic_id, name, email, password, role) VALUES (?, ?, ?, ?, ?)").run(1, "Jane Doe", "receptionist@mediflow.com", "receptionist123", "receptionist");
  db.prepare("INSERT INTO users (clinic_id, name, email, password, role) VALUES (?, ?, ?, ?, ?)").run(1, "John Patient", "patient@mediflow.com", "patient123", "patient");
}

async function startServer() {
  const app = express();
  app.use(express.json());

  // Middleware for SaaS Plan Gating
  const planGating = (req: any, res: any, next: any) => {
    const clinicId = req.headers['x-clinic-id'] || 1;
    const clinic = db.prepare("SELECT subscription_plan FROM clinics WHERE id = ?").get(clinicId);
    req.clinicPlan = clinic?.subscription_plan || 'free';
    next();
  };

  app.use(planGating);

  // API Routes
  app.post("/api/login", (req, res) => {
    const { email, password } = req.body;
    const user = db.prepare(`
      SELECT u.id, u.name, u.email, u.role, u.clinic_id, c.subscription_plan 
      FROM users u 
      JOIN clinics c ON u.clinic_id = c.id 
      WHERE u.email = ? AND u.password = ?
    `).get(email, password);
    if (user) {
      res.json(user);
    } else {
      res.status(401).json({ error: "Invalid credentials" });
    }
  });

  app.get("/api/stats/admin", (req, res) => {
    const clinicId = req.headers['x-clinic-id'] || 1;
    const totalPatients = db.prepare("SELECT COUNT(*) as count FROM patients WHERE clinic_id = ?").get(clinicId).count;
    const totalDoctors = db.prepare("SELECT COUNT(*) as count FROM users WHERE clinic_id = ? AND role = 'doctor'").get(clinicId).count;
    const totalAppointments = db.prepare("SELECT COUNT(*) as count FROM appointments WHERE clinic_id = ?").get(clinicId).count;
    
    res.json({
      totalPatients,
      totalDoctors,
      totalAppointments,
      revenue: 12500,
      commonDiagnosis: "Common Cold",
      planStats: { free: 12, pro: 45 }
    });
  });

  app.get("/api/patients", (req, res) => {
    const clinicId = req.headers['x-clinic-id'] || 1;
    const patients = db.prepare("SELECT * FROM patients WHERE clinic_id = ?").all(clinicId);
    res.json(patients);
  });

  app.post("/api/patients", (req, res) => {
    const clinicId = req.headers['x-clinic-id'] || 1;
    const { name, age, gender, contact, created_by } = req.body;
    
    // Plan restriction check
    if ((req as any).clinicPlan === 'free') {
      const count = db.prepare("SELECT COUNT(*) as count FROM patients WHERE clinic_id = ?").get(clinicId).count;
      if (count >= 10) return res.status(403).json({ error: "Free plan limit reached (10 patients)" });
    }

    const result = db.prepare("INSERT INTO patients (clinic_id, name, age, gender, contact, created_by) VALUES (?, ?, ?, ?, ?, ?)").run(clinicId, name, age, gender, contact, created_by);
    res.json({ id: result.lastInsertRowid });
  });

  app.get("/api/appointments", (req, res) => {
    const clinicId = req.headers['x-clinic-id'] || 1;
    const appointments = db.prepare(`
      SELECT a.*, p.name as patient_name, u.name as doctor_name 
      FROM appointments a
      JOIN patients p ON a.patient_id = p.id
      JOIN users u ON a.doctor_id = u.id
      WHERE a.clinic_id = ?
    `).all(clinicId);
    res.json(appointments);
  });

  app.post("/api/appointments", (req, res) => {
    const clinicId = req.headers['x-clinic-id'] || 1;
    const { patient_id, doctor_id, date, notes } = req.body;
    const result = db.prepare("INSERT INTO appointments (clinic_id, patient_id, doctor_id, date, notes) VALUES (?, ?, ?, ?, ?)").run(clinicId, patient_id, doctor_id, date, notes);
    res.json({ id: result.lastInsertRowid });
  });

  app.patch("/api/clinics/upgrade", (req, res) => {
    const clinicId = req.headers['x-clinic-id'] || 1;
    db.prepare("UPDATE clinics SET subscription_plan = 'pro' WHERE id = ?").run(clinicId);
    res.json({ success: true, plan: 'pro' });
  });

  app.get("/api/diagnosis_logs/:patientId", (req, res) => {
    const logs = db.prepare("SELECT * FROM diagnosis_logs WHERE patient_id = ? ORDER BY created_at DESC").all(req.params.patientId);
    res.json(logs);
  });

  app.post("/api/diagnosis_logs", (req, res) => {
    const clinicId = req.headers['x-clinic-id'] || 1;
    const { patient_id, symptoms, ai_response, risk_level } = req.body;
    const result = db.prepare("INSERT INTO diagnosis_logs (clinic_id, patient_id, symptoms, ai_response, risk_level) VALUES (?, ?, ?, ?, ?)").run(
      clinicId, patient_id, symptoms, JSON.stringify(ai_response), risk_level
    );
    res.json({ id: result.lastInsertRowid });
  });

  app.patch("/api/appointments/:id", (req, res) => {
    const { status } = req.body;
    db.prepare("UPDATE appointments SET status = ? WHERE id = ?").run(status, req.params.id);
    res.json({ success: true });
  });

  app.get("/api/prescriptions/:patientId", (req, res) => {
    const prescriptions = db.prepare(`
      SELECT pr.*, u.name as doctor_name 
      FROM prescriptions pr
      JOIN users u ON pr.doctor_id = u.id
      WHERE pr.patient_id = ?
    `).all(req.params.patientId);
    res.json(prescriptions);
  });

  app.post("/api/prescriptions", (req, res) => {
    const { patient_id, doctor_id, appointment_id, medicines, instructions } = req.body;
    const result = db.prepare("INSERT INTO prescriptions (patient_id, doctor_id, appointment_id, medicines, instructions) VALUES (?, ?, ?, ?, ?)").run(
      patient_id, doctor_id, appointment_id, JSON.stringify(medicines), instructions
    );
    res.json({ id: result.lastInsertRowid });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  const PORT = 3000;
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
