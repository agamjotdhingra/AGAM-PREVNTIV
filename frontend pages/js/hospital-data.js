/**
 * Prevntiv — Hospital Admin sample data (hospital.html).
 * Content mirrors the Figma Hospital Admin "(Standardized)" frames. Ward/bed numbers are a single
 * dataset so Command Center, Ward Management and Bed Roster always agree. No hospital API exists yet.
 */
(() => {
  const wards = [
    { id: "general", name: "General Ward", type: "Medical", prefix: "G", room: "Room", icon: "hospital", beds: 100, occupied: 82, maintenance: 3 },
    { id: "surgical", name: "Surgical Wing East", type: "Surgical", prefix: "S", room: "Room", icon: "scissors", beds: 50, occupied: 42, maintenance: 1 },
    { id: "icu", name: "ICU", type: "Critical Care", prefix: "I", room: "ICU Bay", icon: "heartPulse", beds: 20, occupied: 18, maintenance: 1 },
    { id: "maternity", name: "Maternity Ward", type: "Specialized", prefix: "M", room: "Suite", icon: "baby", beds: 40, occupied: 24, maintenance: 0 },
    { id: "emergency", name: "Emergency Ward", type: "Acute", prefix: "E", room: "Triage", icon: "siren", beds: 25, occupied: 18, maintenance: 1 },
    { id: "paediatric", name: "Paediatric Ward", type: "Specialized", prefix: "P", room: "Room", icon: "baby", beds: 30, occupied: 12, maintenance: 0 },
  ];

  // Deterministic bed generation: occupancy spread through each ward, a few beds under maintenance.
  const beds = [];
  wards.forEach(w => {
    const free = w.beds - w.occupied;
    for (let i = 0; i < w.beds; i++) {
      const n = i + 1;
      // Spread free beds evenly so the roster doesn't show long runs of one status.
      const isFree = Math.floor(((i + 1) * free) / w.beds) > Math.floor((i * free) / w.beds);
      const freeIndex = Math.floor((i * free) / w.beds);
      const status = !isFree ? "Occupied" : freeIndex < w.maintenance ? "Maintenance" : "Available";
      const floor = w.prefix === "I" ? 2 : w.prefix === "M" ? 3 : w.prefix === "E" ? 0 : 1;
      const num = String(floor * 100 + n).padStart(3, "0");          // G-101, I-201, E-001
      beds.push({
        code: `${w.prefix}-${num}`,
        room: w.prefix === "E" ? `Triage ${n}` : w.prefix === "I" ? `ICU Bay ${String.fromCharCode(65 + Math.floor(i / 5))}` : `${w.room} ${floor * 100 + Math.ceil(n / 2)}`,
        wardId: w.id,
        status,
        patient: "",
      });
    }
  });

  const admissions = [
    { id: "a1", date: "24 Jun 2026", time: "10:30 AM", patient: "Aarav Sharma", patientId: "PR-9021A", reason: "Acute Gastroenteritis", wardId: "general", bed: "G-102", physician: "Dr. Meera Reddy", status: "Admitted", scoreIn: 62, scoreNow: 84 },
    { id: "a2", date: "25 Jun 2026", time: "02:15 AM", patient: "Priya Patel", patientId: "PR-7734C", reason: "Severe Respiratory Distress", wardId: "icu", bed: "I-204", physician: "Dr. Vikram Singh", status: "ICU", scoreIn: 38, scoreNow: 51 },
    { id: "a3", date: "26 Jun 2026", time: "08:45 AM", patient: "Rahul Desai", patientId: "PR-5530B", reason: "Post-op Monitoring", wardId: "surgical", bed: "S-105", physician: "Dr. Anita Kumar", status: "Recovery", scoreIn: 58, scoreNow: 77 },
    { id: "a4", date: "26 Jun 2026", time: "11:20 AM", patient: "Neha Gupta", patientId: "PR-6612D", reason: "Mild Concussion Evaluation", wardId: "emergency", bed: "E-012", physician: "Dr. Sanjay Verma", status: "Observation", scoreIn: 71, scoreNow: 80 },
    { id: "a5", date: "20 Jun 2026", time: "09:00 AM", patient: "Karan Joshi", patientId: "PR-4410E", reason: "Viral Fever", wardId: "general", bed: "", physician: "Dr. Meera Reddy", status: "Discharged", scoreIn: 66, scoreNow: 88 },
    { id: "a6", date: "22 Jun 2026", time: "06:10 PM", patient: "Alex Johnson", patientId: "PR-3307F", reason: "Congestive Heart Failure", wardId: "general", bed: "", physician: "Dr. Amit Kumar", status: "Discharged", scoreIn: 44, scoreNow: 79, summaryId: "s-alex" },
    { id: "a7", date: "25 Jun 2026", time: "04:40 PM", patient: "Fatima Shaikh", patientId: "PR-2281G", reason: "Pre-term Labour Monitoring", wardId: "maternity", bed: "M-305", physician: "Dr. Kavya Nair", status: "Admitted", scoreIn: 74, scoreNow: 81 },
    { id: "a8", date: "26 Jun 2026", time: "07:05 AM", patient: "Ishaan Mehta", patientId: "PR-8840H", reason: "Asthma Exacerbation", wardId: "paediatric", bed: "P-108", physician: "Dr. Sneha Patel", status: "Recovery", scoreIn: 60, scoreNow: 78 },
    { id: "a9", date: "23 Jun 2026", time: "01:25 PM", patient: "Sunita Devi", patientId: "PR-1192J", reason: "Hip Fracture Repair", wardId: "surgical", bed: "S-112", physician: "Dr. Farhan Qureshi", status: "Admitted", scoreIn: 55, scoreNow: 63 },
    { id: "a10", date: "26 Jun 2026", time: "12:50 PM", patient: "Rohan Kapoor", patientId: "PR-6025K", reason: "Chest Pain Evaluation", wardId: "emergency", bed: "E-003", physician: "Dr. Sanjay Verma", status: "Observation", scoreIn: 69, scoreNow: 72 },
    { id: "a11", date: "24 Jun 2026", time: "05:30 PM", patient: "Gurpreet Singh", patientId: "PR-7718L", reason: "Diabetic Ketoacidosis", wardId: "icu", bed: "I-211", physician: "Dr. Ananya Iyer", status: "ICU", scoreIn: 33, scoreNow: 47 },
    { id: "a12", date: "19 Jun 2026", time: "10:15 AM", patient: "Meera Krishnan", patientId: "PR-9903M", reason: "Appendectomy", wardId: "surgical", bed: "", physician: "Dr. Anita Kumar", status: "Discharged", scoreIn: 64, scoreNow: 86 },
  ];

  // Place admitted patients in their beds (overrides the generated status for that bed).
  admissions.filter(a => a.bed).forEach(a => {
    const bed = beds.find(b => b.code === a.bed);
    if (bed) { bed.status = "Occupied"; bed.patient = a.patient; }
  });

  const summaries = {
    "s-alex": {
      admissionId: "a6",
      patient: "Alex Johnson",
      admitted: "22 June 2026",
      discharged: "26 June 2026",
      wardBed: "Cardiology Wing, Bed 12B",
      physician: "Dr. Amit Kumar",
      signedAt: "26 June 2026, 3:45 PM",
      diagnosis: "Acute exacerbation of congestive heart failure (CHF) secondary to uncontrolled hypertension. Patient presented with severe dyspnea, bilateral pedal edema, and elevated BNP levels.",
      course: "Patient was admitted via the ER on 22 June 2026 with symptoms of acute CHF. Initial management included IV diuretics (Furosemide) and supplemental oxygen. Over the course of 48 hours, the patient exhibited significant diuresis with resolution of pedal edema and improved oxygen saturation on room air. Blood pressure was stabilized using a combination of ACE inhibitors and beta-blockers. Echocardiogram performed on 24 June confirmed an ejection fraction of 40%. The patient transitioned to oral medications on 25 June and remained hemodynamically stable, ambulating without dyspnea, prior to discharge planning.",
      procedures: [
        { icon: "activity", name: "Transthoracic Echocardiogram (TTE)", detail: "24 June 2026 — Showed LVEF of 40%, mild mitral regurgitation." },
        { icon: "flask", name: "Comprehensive Metabolic Panel & BNP", detail: "22 June 2026 — BNP > 800 pg/mL on admission, normalized prior to discharge." },
      ],
      medications: [
        { name: "Lisinopril", dose: "10 mg", frequency: "Once daily (morning)" },
        { name: "Carvedilol", dose: "3.125 mg", frequency: "Twice daily" },
        { name: "Furosemide", dose: "40 mg", frequency: "Once daily (morning)" },
      ],
      instructions: [
        "Weigh yourself daily every morning. Call the clinic if you gain more than 2 lbs in a day or 5 lbs in a week.",
        "Maintain a low-sodium diet (less than 2000 mg per day).",
        "Restrict fluid intake to 1.5 Liters per day.",
        "Take all medications exactly as prescribed. Do not skip doses.",
        "Seek immediate emergency care if you experience severe shortness of breath at rest, chest pain, or fainting.",
      ],
      followUp: { when: "10 July 2026, 10:00 AM", where: "Cardiology Clinic with Dr. Amit Kumar" },
    },
  };

  const staff = [
    { name: "Dr. Ananya Iyer", qualification: "MBBS, MD (Internal Medicine)", empId: "EMP-7721", role: "Doctor", shiftTime: "8:00 AM - 4:00 PM", shift: "Morning", onDuty: true },
    { name: "Kavita Sharma", qualification: "B.Sc Nursing", empId: "EMP-7804", role: "Nurse", shiftTime: "12:00 AM - 8:00 AM", shift: "Night", onDuty: false },
    { name: "Rajeev Menon", qualification: "MHA", empId: "EMP-6502", role: "Admin", shiftTime: "9:00 AM - 5:00 PM", shift: "General", onDuty: true },
    { name: "Dr. Meera Reddy", qualification: "MBBS, MD (General Medicine)", empId: "EMP-7110", role: "Doctor", shiftTime: "8:00 AM - 4:00 PM", shift: "Morning", onDuty: true },
    { name: "Dr. Vikram Singh", qualification: "MBBS, DM (Critical Care)", empId: "EMP-6987", role: "Doctor", shiftTime: "4:00 PM - 12:00 AM", shift: "Evening", onDuty: false },
    { name: "Sister Mary Thomas", qualification: "M.Sc Nursing (Critical Care)", empId: "EMP-6215", role: "Nurse", shiftTime: "8:00 AM - 4:00 PM", shift: "Morning", onDuty: true },
    { name: "Dr. Anita Kumar", qualification: "MBBS, MS (General Surgery)", empId: "EMP-7342", role: "Doctor", shiftTime: "8:00 AM - 4:00 PM", shift: "Morning", onDuty: true },
    { name: "Pooja Nair", qualification: "GNM", empId: "EMP-8011", role: "Nurse", shiftTime: "4:00 PM - 12:00 AM", shift: "Evening", onDuty: false },
    { name: "Dr. Sanjay Verma", qualification: "MBBS, MD (Emergency Medicine)", empId: "EMP-7590", role: "Doctor", shiftTime: "12:00 AM - 8:00 AM", shift: "Night", onDuty: false },
    { name: "Arjun Pillai", qualification: "B.Sc Nursing", empId: "EMP-8126", role: "Nurse", shiftTime: "8:00 AM - 4:00 PM", shift: "Morning", onDuty: true },
    { name: "Sunil Rao", qualification: "B.Com, PGDHM", empId: "EMP-5904", role: "Admin", shiftTime: "9:00 AM - 5:00 PM", shift: "General", onDuty: true },
    { name: "Dr. Kavya Nair", qualification: "MBBS, MS (Obstetrics)", empId: "EMP-7466", role: "Doctor", shiftTime: "8:00 AM - 4:00 PM", shift: "Morning", onDuty: true },
  ];

  // ---------- Billing (daily room rates in ₹; payer and settlement per admission) ----------
  const rates = { general: 4500, surgical: 9500, icu: 28000, maternity: 7500, emergency: 6000, paediatric: 5200 };
  const billing = {
    a1: { payer: "Insurance" }, a2: { payer: "Ayushman Bharat" }, a3: { payer: "Insurance" }, a4: { payer: "Cash" },
    a5: { payer: "Cash", discharged: "23 Jun 2026", status: "Paid" },
    a6: { payer: "Insurance", discharged: "26 Jun 2026", status: "Pending" },
    a7: { payer: "Corporate" }, a8: { payer: "Ayushman Bharat" }, a9: { payer: "Insurance" }, a10: { payer: "Cash" },
    a11: { payer: "Insurance" },
    a12: { payer: "Corporate", discharged: "22 Jun 2026", status: "Overdue" },
  };
  // Invoices for patients discharged earlier in June (not in the admissions list above).
  const pastInvoices = [
    { id: "INV-26-0584", patient: "Deepak Malhotra", patientId: "PR-5120N", wardId: "surgical", admitted: "02 Jun 2026", discharged: "08 Jun 2026", payer: "Insurance", amount: 214500, status: "Paid" },
    { id: "INV-26-0591", patient: "Lakshmi Narayan", patientId: "PR-4471P", wardId: "general", admitted: "05 Jun 2026", discharged: "09 Jun 2026", payer: "Ayushman Bharat", amount: 41200, status: "Paid" },
    { id: "INV-26-0602", patient: "Harpreet Kaur", patientId: "PR-3390Q", wardId: "maternity", admitted: "08 Jun 2026", discharged: "11 Jun 2026", payer: "Corporate", amount: 96800, status: "Paid" },
    { id: "INV-26-0617", patient: "Mohammed Irfan", patientId: "PR-8812R", wardId: "icu", admitted: "06 Jun 2026", discharged: "13 Jun 2026", payer: "Insurance", amount: 382400, status: "Pending" },
    { id: "INV-26-0623", patient: "Ritu Agarwal", patientId: "PR-2275S", wardId: "general", admitted: "12 Jun 2026", discharged: "15 Jun 2026", payer: "Cash", amount: 28900, status: "Overdue" },
    { id: "INV-26-0630", patient: "Siddharth Rao", patientId: "PR-6601T", wardId: "emergency", admitted: "15 Jun 2026", discharged: "16 Jun 2026", payer: "Cash", amount: 18400, status: "Paid" },
    { id: "INV-26-0641", patient: "Anjali Bose", patientId: "PR-7754U", wardId: "paediatric", admitted: "14 Jun 2026", discharged: "18 Jun 2026", payer: "Ayushman Bharat", amount: 33600, status: "Pending" },
    { id: "INV-26-0652", patient: "Varun Chopra", patientId: "PR-1906V", wardId: "surgical", admitted: "13 Jun 2026", discharged: "19 Jun 2026", payer: "Insurance", amount: 198700, status: "Overdue" },
  ];
  // Hospital-wide monthly totals (₹), Jan–Jun 2026.
  const revenue = [
    { month: "Jan", billed: 14200000, collected: 12850000 },
    { month: "Feb", billed: 13650000, collected: 12480000 },
    { month: "Mar", billed: 15100000, collected: 13720000 },
    { month: "Apr", billed: 15880000, collected: 14310000 },
    { month: "May", billed: 16940000, collected: 15260000 },
    { month: "Jun", billed: 17820000, collected: 15530000 },
  ];

  window.HOSPITAL_DATA = {
    hospital: { name: "Apollo Medics", city: "New Delhi" },
    rates, billing, pastInvoices, revenue,
    asOf: "26 June 2026",
    lastSynced: "2 minutes ago.",
    onDuty: { doctors: 42, nurses: 86 },
    staffTotal: 214,
    wards, beds, admissions, summaries, staff,
  };
})();
