/**
 * Prevntiv — Lab Admin sample data (lab.html).
 * Mirrors the Figma Lab Admin "(Standardized)" frames. One category list is used everywhere
 * (the frames mixed "Hematology/Biochemistry…" with "Blood Work/Imaging…"). No lab API exists yet.
 */
window.LAB_DATA = {
  lab: { name: "Apollo Diagnostics" },
  lastUpdated: "Today, 09:45 AM IST",
  // Historical totals before the sample report list below.
  // All-time totals since onboarding (about 12 months at ~40 reports a day). byType sums to published.
  today: "26 June 2026",
  totals: { published: 14976, patientsServed: 3892, critical: 418 },
  byType: { Hematology: 4944, Biochemistry: 6336, Radiology: 2208, Pathology: 1488 },
  categories: ["Hematology", "Biochemistry", "Radiology", "Pathology", "Cardiology", "Endocrinology"],

  patients: [
    { id: "PRE-9921-A", name: "Rajesh Kumar", age: 34, gender: "Male", blood: "O+", mobile: "+91 98765 43210", lastVisit: "26 June 2026", risk: "Low" },
    { id: "PRE-9922-B", name: "Priya Sharma", age: 29, gender: "Female", blood: "B+", mobile: "+91 87234 56789", lastVisit: "26 June 2026", risk: "Low" },
    { id: "PRE-9923-C", name: "Amit Patel", age: 52, gender: "Male", blood: "A+", mobile: "+91 99887 76655", lastVisit: "25 June 2026", risk: "Medium" },
    { id: "PRE-1042-C", name: "Meenakshi Iyer", age: 59, gender: "Female", blood: "AB+", mobile: "+91 94440 12873", lastVisit: "25 June 2026", risk: "High" },
    { id: "PRE-7731-D", name: "Sunita Rao", age: 47, gender: "Female", blood: "O−", mobile: "+91 98450 33012", lastVisit: "23 June 2026", risk: "Medium" },
    { id: "PRE-6604-E", name: "Vikram Singh", age: 41, gender: "Male", blood: "B−", mobile: "+91 98100 77231", lastVisit: "22 June 2026", risk: "Low" },
  ],

  reports: [
    { id: "RPT-9921-A", name: "Complete Blood Count", patientId: "PRE-9921-A", category: "Hematology", date: "26 June 2026", status: "Critical", findings: "Haemoglobin 7.9 g/dL (low). WBC 14,200/µL (raised). Recommend urgent physician review." },
    { id: "RPT-9922-B", name: "Lipid Profile", patientId: "PRE-9922-B", category: "Biochemistry", date: "26 June 2026", status: "Normal", findings: "Total cholesterol 182 mg/dL, LDL 104 mg/dL, HDL 52 mg/dL. Within reference ranges." },
    { id: "RPT-9923-C", name: "Chest X-Ray (PA View)", patientId: "PRE-9923-C", category: "Radiology", date: "25 June 2026", status: "Normal", findings: "Lung fields clear. Cardiac silhouette within normal limits." },
    { id: "RPT-9924-D", name: "HbA1c", patientId: "PRE-1042-C", category: "Biochemistry", date: "25 June 2026", status: "Critical", findings: "HbA1c 10.4% — poorly controlled diabetes. Flagged to treating physician." },
    { id: "RPT-2026-8901", name: "Comprehensive Metabolic Panel", patientId: "PRE-9921-A", category: "Biochemistry", date: "24 June 2026", status: "Critical", findings: "Serum potassium 6.1 mmol/L (high). Creatinine 1.9 mg/dL." },
    { id: "RPT-2026-8902", name: "Lipid Profile", patientId: "PRE-9922-B", category: "Cardiology", date: "24 June 2026", status: "Normal", findings: "Repeat profile for cardiology follow-up. No significant change." },
    { id: "RPT-2026-8903", name: "Thyroid Panel", patientId: "PRE-9923-C", category: "Endocrinology", date: "24 June 2026", status: "Normal", findings: "TSH 2.1 mIU/L, Free T4 1.2 ng/dL. Euthyroid." },
    { id: "RPT-2026-8904", name: "Complete Blood Count (CBC)", patientId: "PRE-7731-D", category: "Hematology", date: "23 June 2026", status: "Critical", findings: "Platelets 48,000/µL (low). Peripheral smear advised." },
    { id: "RPT-2026-8905", name: "Urinalysis Routine", patientId: "PRE-6604-E", category: "Pathology", date: "22 June 2026", status: "Normal", findings: "No pus cells, protein or glucose detected." },
    { id: "RPT-2026-8906", name: "Echocardiogram", patientId: "PRE-1042-C", category: "Cardiology", date: "22 June 2026", status: "Normal", findings: "LVEF 58%. No regional wall motion abnormality." },
    { id: "RPT-2026-8907", name: "Liver Function Test", patientId: "PRE-6604-E", category: "Biochemistry", date: "21 June 2026", status: "Normal", findings: "ALT 28 U/L, AST 24 U/L, bilirubin 0.8 mg/dL." },
    { id: "RPT-2026-8908", name: "MRI Lumbar Spine", patientId: "PRE-7731-D", category: "Radiology", date: "20 June 2026", status: "Normal", findings: "Mild disc desiccation at L4–L5 without nerve root compression." },
  ],

  // Collected samples awaiting a report. collectedHoursAgo is relative to "now" on the dashboard.
  worklist: [
    { id: "SMP-44821", patientId: "PRE-1042-C", test: "Lipid Profile", category: "Biochemistry", collectedHoursAgo: 20, slaHours: 24, priority: "Routine" },
    { id: "SMP-44826", patientId: "PRE-9921-A", test: "Serum Electrolytes", category: "Biochemistry", collectedHoursAgo: 5, slaHours: 6, priority: "Urgent" },
    { id: "SMP-44830", patientId: "PRE-6604-E", test: "Complete Blood Count", category: "Hematology", collectedHoursAgo: 3, slaHours: 12, priority: "Routine" },
    { id: "SMP-44833", patientId: "PRE-7731-D", test: "Peripheral Smear", category: "Hematology", collectedHoursAgo: 9, slaHours: 12, priority: "Urgent" },
    { id: "SMP-44837", patientId: "PRE-9923-C", test: "HbA1c", category: "Biochemistry", collectedHoursAgo: 2, slaHours: 24, priority: "Routine" },
  ],
  // Average hours from collection to published report, last 30 days, and the lab's target.
  turnaround: { Hematology: 6.2, Biochemistry: 9.8, Radiology: 18.5, Pathology: 26.4, Cardiology: 14.1, Endocrinology: 22.7 },
  turnaroundTarget: 24,
  integrations: [
    { id: "abha", name: "ABHA / ABDM Health Locker", detail: "Push reports to patients' health lockers", connected: true },
    { id: "lis", name: "Lab Information System (HL7)", detail: "Import results from analysers", connected: true },
    { id: "whatsapp", name: "WhatsApp report delivery", detail: "Send report links to patients", connected: false },
    { id: "ehr", name: "Hospital EHR bridge", detail: "Share critical values with treating physicians", connected: false },
  ],
};
