/**
 * Prevntiv — Doctor portal sample data (doctor.html).
 * Mirrors the Figma doctor frames (Priority Queue, Doctor Patient Registry, Consultation Chat,
 * Create Prescription / Nutrition, Doctor Profile). One doctor is used throughout; the frames
 * alternated between "Dr. Amit Kumar" and "Dr. Aditi Sharma". No clinician API exists yet.
 */
window.DOCTOR_DATA = {
  doctor: {
    name: "Dr. Amit Kumar",
    title: "Senior Cardiologist",
    qualification: "MBBS, MD - Cardiology",
    specialization: "Cardiology",
    license: "MCI-123456",
    fee: 1500,
    mobile: "9876543210",
    email: "dr.amit.kumar@prevntiv.in",
    yearsExperience: 15,
    totals: { patients: 1200, consultations: 5000 },
    // Last 6 months of consultations (Jan–Jun 2026), patient rating and median reply time.
    monthly: [312, 334, 351, 368, 389, 402],
    rating: 4.8, reviews: 326, replyMinutes: 18,
    bio: "Dr. Amit Kumar is a Senior Cardiologist with over 15 years of practice. He specialises in interventional cardiology and has performed numerous complex angioplasties. Committed to preventive heart care, he believes in early detection and lifestyle management.",
    experience: [
      { role: "Senior Cardiologist", place: "Apollo Hospital", from: "2010", to: "Present" },
      { role: "Consultant", place: "Wellness Center", from: "2002", to: "2008" },
    ],
  },

  specializations: ["Cardiology", "Endocrinology", "General Medicine", "Internal Medicine", "Nephrology", "Neurology", "Nutrition & Dietetics", "Pulmonology"],

  // risk is the clinical triage level recorded on the patient, not derived from the score.
  patients: [
    { id: "PRV-882-901", name: "Priya Sharma", sex: "F", age: 32, blood: "O+", score: 85, risk: "Healthy", conditions: ["Dyslipidaemia"], meds: ["Rosuvastatin 10 mg"], lastVisit: "24 Jun 2026" },
    { id: "PRV-102-445", name: "Amit Patel", sex: "M", age: 45, blood: "B−", score: 58, risk: "Moderate", conditions: ["Type 2 diabetes"], meds: ["Metformin 500 mg"], lastVisit: "22 Jun 2026" },
    { id: "PRV-993-211", name: "Rohan Nair", sex: "M", age: 61, blood: "AB+", score: 32, risk: "Critical", conditions: ["Coronary artery disease", "Hypertension"], meds: ["Aspirin 75 mg", "Atorvastatin 40 mg", "Amlodipine 5 mg"], lastVisit: "25 Jun 2026" },
    { id: "PRV-441-766", name: "Sunita Desai", sex: "F", age: 28, blood: "A+", score: 92, risk: "Healthy", conditions: [], meds: [], lastVisit: "12 Jun 2026" },
    { id: "PRV-982-44X", name: "Ananya Sharma", sex: "F", age: 54, blood: "B+", score: 42, risk: "Critical", conditions: ["Hypertension"], meds: ["Telmisartan 40 mg"], lastVisit: "26 Jun 2026" },
    { id: "PRV-331-29N", name: "Vikram Desai", sex: "M", age: 49, blood: "O+", score: 68, risk: "High", conditions: ["Post-op (CABG)"], meds: ["Clopidogrel 75 mg", "Metoprolol 25 mg"], lastVisit: "19 Jun 2026" },
    { id: "PRV-774-1CQ", name: "Neha Reddy", sex: "F", age: 38, blood: "A−", score: 75, risk: "Moderate", conditions: ["Hypothyroidism"], meds: ["Levothyroxine 50 mcg"], lastVisit: "10 Jun 2026" },
    { id: "PRV-110-2FF", name: "Rajesh Kumar", sex: "M", age: 41, blood: "B+", score: 92, risk: "Healthy", conditions: [], meds: ["Vitamin D3 60k IU weekly"], lastVisit: "26 Jun 2026" },
    { id: "PRV-433-9ML", name: "Priya Patel", sex: "F", age: 36, blood: "O−", score: null, risk: "Unknown", conditions: [], meds: [], lastVisit: "—" },
    { id: "PRV-562-08K", name: "Neha Kapoor", sex: "F", age: 44, blood: "AB−", score: 71, risk: "Moderate", conditions: ["PCOS"], meds: ["Metformin 500 mg"], lastVisit: "22 Jun 2026" },
    { id: "PRV-640-13D", name: "Arjun Menon", sex: "M", age: 57, blood: "A+", score: 61, risk: "High", conditions: ["Atrial fibrillation"], meds: ["Apixaban 5 mg"], lastVisit: "18 Jun 2026" },
    { id: "PRV-718-55P", name: "Kavita Joshi", sex: "F", age: 63, blood: "B+", score: 79, risk: "Moderate", conditions: ["Osteoarthritis"], meds: [], lastVisit: "15 Jun 2026" },
  ],

  // Figma: Priority Queue. status: Active | Scheduled | Completed | Cancelled
  queue: [
    { id: "q1", patientId: "PRV-982-44X", date: "26 June 2026", time: "09:30 AM", type: "Video", status: "Active", reason: "Severe chest pain, shortness of breath" },
    { id: "q2", patientId: "PRV-331-29N", date: "26 June 2026", time: "10:15 AM", type: "In-person", status: "Scheduled", reason: "Post-op follow-up, fever" },
    { id: "q3", patientId: "PRV-774-1CQ", date: "26 June 2026", time: "11:00 AM", type: "Tele", status: "Scheduled", reason: "Routine check-up, thyroid review" },
    { id: "q4", patientId: "PRV-640-13D", date: "26 June 2026", time: "12:30 PM", type: "In-person", status: "Scheduled", reason: "Palpitations, INR review" },
    { id: "q5", patientId: "PRV-110-2FF", date: "26 June 2026", time: "08:00 AM", type: "Video", status: "Completed", reason: "Prescription refill" },
    { id: "q6", patientId: "PRV-433-9ML", date: "26 June 2026", time: "02:00 PM", type: "In-person", status: "Cancelled", reason: "Patient requested reschedule" },
  ],

  // Figma: Doctor Consultation Chat. from: "doctor" | "patient"
  threads: [
    { patientId: "PRV-882-901", unread: 2, messages: [
      { from: "doctor", text: "Hello Priya, I've reviewed your latest lipid profile. The LDL levels have come down slightly since last month.", time: "10:32 AM" },
      { from: "doctor", text: "Are you experiencing any side effects with the current dosage of Rosuvastatin?", time: "10:33 AM" },
      { from: "patient", text: "Hi Doctor. No side effects, but I sometimes feel a bit tired in the evenings. Is that related?", time: "10:38 AM" },
      { from: "patient", text: "Thank you, doctor. I'll get those tests done this week.", time: "10:42 AM" },
    ] },
    { patientId: "PRV-102-445", unread: 0, messages: [
      { from: "patient", text: "Uploaded my HbA1c report from Apollo Diagnostics.", time: "Yesterday" },
      { from: "doctor", text: "Thanks Amit. The report looks much better now — keep the same dose.", time: "Yesterday" },
    ] },
    { patientId: "PRV-562-08K", unread: 0, messages: [
      { from: "patient", text: "Could you refill my Metformin?", time: "Mon" },
      { from: "doctor", text: "Prescription refilled.", time: "Mon" },
    ] },
  ],

  frequencies: ["Once daily (OD)", "Twice daily (BD)", "Three times daily (TDS)", "Four times daily (QID)", "At bedtime (HS)", "As needed (SOS)", "Once weekly"],
  labTests: ["Complete Blood Count", "Lipid Profile", "HbA1c", "Thyroid Panel", "Liver Function Test", "Kidney Function Test", "Serum Electrolytes", "ECG", "2D Echocardiogram", "Troponin I", "Vitamin D (25-OH)", "Urinalysis"],
};
