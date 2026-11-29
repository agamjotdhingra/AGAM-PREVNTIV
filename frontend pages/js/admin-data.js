/**
 * Prevntiv — Platform Admin sample data.
 * Content mirrors the Figma "(Standardized)" Platform Admin frames. There is no admin API yet;
 * replace window.ADMIN_DATA with real endpoints when the backend exists.
 */
window.ADMIN_DATA = {
  kpis: {
    totalPatients: 12480,
    totalDoctors: 842,
    totalLabs: 156,
    totalHospitals: 84,
    criticalPatients: 214,
    todaysAppointments: 538,
    totalReports: 45210,
  },

  regions: [
    { region: "Maharashtra", patients: 4280, hospitals: 28, labs: 41, doctors: 268 },
    { region: "Karnataka", patients: 3150, hospitals: 20, labs: 36, doctors: 214 },
    { region: "Delhi NCR", patients: 2820, hospitals: 19, labs: 42, doctors: 205 },
    { region: "Tamil Nadu", patients: 2230, hospitals: 17, labs: 37, doctors: 155 },
  ],

  performance: {
    summary: "4.2% average — down 0.8% from last month",
    appointmentVolume: [
      { month: "Jan", value: 8120 }, { month: "Feb", value: 9040 }, { month: "Mar", value: 10210 },
      { month: "Apr", value: 11030 }, { month: "May", value: 12460 }, { month: "Jun", value: 13780 },
    ],
    turnaround: [
      { label: "Doctors", hours: 14 }, { label: "Hospitals", hours: 22 },
      { label: "Labs", hours: 18 }, { label: "Patients", hours: 2 },
    ],
    turnaroundMax: 24,
  },

  auditTrail: [
    { time: "26 Jun 2026, 14:20", operator: "Dr. Ananya Iyer", role: "Doctor", patient: "Rajesh Kumar", patientId: "PRE-9921-A", action: "View" },
    { time: "26 Jun 2026, 14:15", operator: "SysAdmin_01", role: "Admin", patient: "Meenakshi Iyer", patientId: "PRE-1042-C", action: "Export" },
    { time: "26 Jun 2026, 13:50", operator: "Dr. Vikram Singh", role: "Doctor", patient: "Amit Patel", patientId: "PRE-8834-B", action: "Update" },
  ],

  riskDistribution: [
    // Counts sum to kpis.totalPatients; Critical equals kpis.criticalPatients.
    { label: "Healthy", count: 7898, color: "#10B981" },
    { label: "Moderate", count: 3120, color: "#F59E0B" },
    { label: "High", count: 1248, color: "#F97316" },
    { label: "Critical", count: 214, color: "#991B1B" },
  ],

  activity: [
    { icon: "hospital", tone: "violet", title: "New hospital onboarded: Apollo Speciality", time: "2 mins ago" },
    { icon: "verified", tone: "blue", title: "Dr. Vikram Singh verified", time: "15 mins ago" },
    { icon: "alert", tone: "red", title: "Critical risk alert: Meenakshi Iyer", time: "45 mins ago", critical: true },
    { icon: "report", tone: "green", title: "54 new lab reports published", time: "1 hour ago" },
    { icon: "calendar", tone: "slate", title: "Weekly report generated", time: "2 hours ago" },
  ],

  verifications: [
    { id: "v1", name: "Dr. Rajesh Kumar", email: "rajesh.k@example.com", phone: "+91 98765 43210", role: "Doctor", detail: "Cardiology", lines: ["MBBS, MD (12 yrs exp)", "LIC-998877"], date: "25 June 2026", time: "10:45 AM" },
    { id: "v2", name: "Priya Sharma", email: "contact@citydiagnostics.in", phone: "+91 87234 56789", role: "Lab Admin", detail: "City Diagnostics", lines: ["123 Health St, Andheri West, Mumbai", "REG-554433"], date: "25 June 2026", time: "09:15 AM" },
    { id: "v3", name: "Amit Patel", email: "admin@apollospeciality.com", phone: "+91 99887 76655", role: "Hospital Admin", detail: "Apollo Speciality Hospital", lines: ["Facility Capacity: 250 Beds", "REG-112233"], date: "24 June 2026", time: "04:30 PM" },
    { id: "v4", name: "Dr. Kavya Nair", email: "kavya.nair@example.com", phone: "+91 90031 22874", role: "Doctor", detail: "Dermatology", lines: ["MBBS, DVD (7 yrs exp)", "LIC-871204"], date: "24 June 2026", time: "11:05 AM" },
    { id: "v5", name: "Sanjay Gupta", email: "ops@lifelinelabs.in", phone: "+91 98110 45521", role: "Lab Admin", detail: "Lifeline Labs", lines: ["Sector 18, Noida, Uttar Pradesh", "REG-660918"], date: "23 June 2026", time: "06:40 PM" },
    { id: "v6", name: "Dr. Farhan Qureshi", email: "farhan.q@example.com", phone: "+91 97733 10982", role: "Doctor", detail: "Orthopaedics", lines: ["MBBS, MS Ortho (10 yrs exp)", "LIC-552310"], date: "23 June 2026", time: "02:10 PM" },
    { id: "v7", name: "Neha Joshi", email: "admin@sahyadrihospital.com", phone: "+91 92255 66110", role: "Hospital Admin", detail: "Sahyadri Hospital", lines: ["Facility Capacity: 180 Beds", "REG-339102"], date: "22 June 2026", time: "10:00 AM" },
    { id: "v8", name: "Dr. Arjun Menon", email: "arjun.menon@example.com", phone: "+91 98470 33215", role: "Doctor", detail: "Neurology", lines: ["MBBS, DM Neuro (9 yrs exp)", "LIC-774102"], date: "22 June 2026", time: "09:20 AM" },
    { id: "v9", name: "Ritu Bansal", email: "hello@precisionpath.in", phone: "+91 98290 77401", role: "Lab Admin", detail: "Precision Path Labs", lines: ["MI Road, Jaipur, Rajasthan", "REG-118804"], date: "21 June 2026", time: "05:55 PM" },
    { id: "v10", name: "Dr. Sneha Reddy", email: "sneha.reddy@example.com", phone: "+91 99490 11872", role: "Doctor", detail: "Paediatrics", lines: ["MBBS, MD Paeds (6 yrs exp)", "LIC-663019"], date: "21 June 2026", time: "12:30 PM" },
    { id: "v11", name: "Vivek Rao", email: "admin@sunrisemedicity.com", phone: "+91 90080 22156", role: "Hospital Admin", detail: "Sunrise Medicity", lines: ["Facility Capacity: 320 Beds", "REG-450071"], date: "20 June 2026", time: "03:45 PM" },
    { id: "v12", name: "Dr. Ishaan Kapoor", email: "ishaan.k@example.com", phone: "+91 98100 64420", role: "Doctor", detail: "General Medicine", lines: ["MBBS (4 yrs exp)", "LIC-905517"], date: "20 June 2026", time: "10:10 AM" },
  ],

  labs: [
    { name: "Apollo Diagnostics", reg: "REG-2022-8472", address: "45, Jubilee Hills, Road No. 36, Hyderabad, Telangana 500033", status: "Active" },
    { name: "Dr. Lal PathLabs", reg: "REG-2022-1193", address: "Block E, Connaught Place, New Delhi 110001", status: "Active" },
    { name: "Metropolis Healthcare", reg: "REG-2024-5501", address: "254B, Dr Annie Besant Rd, Worli, Mumbai, Maharashtra 400030", status: "Active" },
    { name: "Thyrocare Technologies", reg: "REG-2021-3307", address: "D-37/1, TTC MIDC, Turbhe, Navi Mumbai 400703", status: "Active" },
    { name: "SRL Diagnostics", reg: "REG-2023-7716", address: "Plot 31, Sector 18, Gurugram, Haryana 122015", status: "Active" },
    { name: "Vijaya Diagnostic Centre", reg: "REG-2023-2289", address: "3-6-16, Himayatnagar, Hyderabad, Telangana 500029", status: "Pending Review" },
    { name: "Neuberg Diagnostics", reg: "REG-2024-0412", address: "Anna Salai, Teynampet, Chennai, Tamil Nadu 600018", status: "Active" },
    { name: "Suburban Diagnostics", reg: "REG-2022-6654", address: "Sunshine Bldg, Andheri West, Mumbai 400058", status: "Suspended" },
    { name: "City Diagnostics", reg: "REG-2025-1120", address: "123 Health St, Andheri West, Mumbai 400053", status: "Pending Review" },
    { name: "Lifeline Labs", reg: "REG-2025-0918", address: "Sector 18, Noida, Uttar Pradesh 201301", status: "Pending Review" },
  ],

  patients: [
    { name: "Arjun Sharma", gender: "Male", age: 45, healthId: "#PR-8921A", risk: "Medium", score: 82 },
    { name: "Priya Kapoor", gender: "Female", age: 32, healthId: "#PR-6232B", risk: "Low", score: 95 },
    { name: "Rajesh Mehta", gender: "Male", age: 68, healthId: "#PR-1189C", risk: "High", score: 42 },
    { name: "Sunita Devi", gender: "Female", age: 71, healthId: "#PR-8823D", risk: "Medium", score: 68 },
    { name: "Meenakshi Iyer", gender: "Female", age: 59, healthId: "#PR-1042C", risk: "Critical", score: 31 },
    { name: "Amit Patel", gender: "Male", age: 52, healthId: "#PR-8834B", risk: "Medium", score: 74 },
    { name: "Rohan Desai", gender: "Male", age: 28, healthId: "#PR-3310E", risk: "Low", score: 91 },
    { name: "Fatima Shaikh", gender: "Female", age: 37, healthId: "#PR-5521F", risk: "Low", score: 88 },
    { name: "Karan Malhotra", gender: "Male", age: 61, healthId: "#PR-7745G", risk: "High", score: 49 },
    { name: "Ananya Rao", gender: "Female", age: 24, healthId: "#PR-2208H", risk: "Low", score: 97 },
    { name: "Gurpreet Singh", gender: "Male", age: 55, healthId: "#PR-6690J", risk: "Medium", score: 71 },
  ],

  hospitals: [
    { name: "Apollo Medics", city: "New Delhi, Delhi", reg: "REG-2023-8842A", beds: 450, status: "Active" },
    { name: "Fortis Healthcare", city: "Mumbai, Maharashtra", reg: "REG-2021-3378B", beds: 820, status: "Active" },
    { name: "Max Super Speciality", city: "Gurugram, Haryana", reg: "REG-2024-1150C", beds: 250, status: "Pending Review" },
    { name: "Manipal Hospital", city: "Bengaluru, Karnataka", reg: "REG-2020-4471D", beds: 600, status: "Active" },
    { name: "Kokilaben Dhirubhai Ambani", city: "Mumbai, Maharashtra", reg: "REG-2019-2290E", beds: 750, status: "Active" },
    { name: "Sahyadri Hospital", city: "Pune, Maharashtra", reg: "REG-2025-3391F", beds: 180, status: "Pending Review" },
    { name: "MIOT International", city: "Chennai, Tamil Nadu", reg: "REG-2022-5518G", beds: 1000, status: "Active" },
    { name: "Sunrise Medicity", city: "Jaipur, Rajasthan", reg: "REG-2025-4500H", beds: 320, status: "Suspended" },
    { name: "Narayana Health", city: "Bengaluru, Karnataka", reg: "REG-2018-1102J", beds: 900, status: "Active" },
  ],

  doctors: [
    { name: "Dr. Rajesh Kumar", id: "D-4092", specialization: "Cardiology", license: "MCI-847291", status: "Active" },
    { name: "Dr. Sneha Patel", id: "D-4103", specialization: "Pediatrics", license: "MCI-993021", status: "Active" },
    { name: "Dr. Amit Menon", id: "D-3988", specialization: "Neurology", license: "MCI-774102", status: "On Leave" },
    { name: "Dr. Ananya Iyer", id: "D-4011", specialization: "Endocrinology", license: "MCI-662810", status: "Active" },
    { name: "Dr. Vikram Singh", id: "D-4120", specialization: "Internal Medicine", license: "MCI-551902", status: "Active" },
    { name: "Dr. Kavya Nair", id: "D-4127", specialization: "Dermatology", license: "MCI-871204", status: "Active" },
    { name: "Dr. Farhan Qureshi", id: "D-3877", specialization: "Orthopaedics", license: "MCI-552310", status: "On Leave" },
    { name: "Dr. Meera Krishnan", id: "D-3765", specialization: "Gynaecology", license: "MCI-440981", status: "Active" },
    { name: "Dr. Harsh Vardhan", id: "D-3650", specialization: "Pulmonology", license: "MCI-330145", status: "Inactive" },
    { name: "Dr. Neel Banerjee", id: "D-4133", specialization: "Oncology", license: "MCI-918822", status: "Active" },
  ],

  notifications: [
    { id: "n1", icon: "alert", tone: "amber", title: "Inventory Alert: Low Stock", body: "Paracetamol 500mg stock is below the minimum threshold (15 units remaining). Please reorder immediately to avoid shortages in the upcoming week.", time: "10 mins ago", read: false },
    { id: "n2", icon: "calendar", tone: "slate", title: "New Appointment Scheduled", body: "Patient Rahul Sharma has scheduled a follow-up consultation with Dr. Kapoor for tomorrow at 10:30 AM.", time: "2 hours ago", read: true },
    { id: "n3", icon: "flask", tone: "green", title: "Lab Results Available", body: "Complete Blood Count (CBC) results for patient Priya Patil are now available for review in the patient portal.", time: "Yesterday", read: false },
    { id: "n4", icon: "verified", tone: "blue", title: "12 verification requests awaiting review", body: "New doctor, lab and hospital applications were submitted in the last 7 days.", time: "Yesterday", read: false },
    { id: "n5", icon: "report", tone: "green", title: "Weekly platform report ready", body: "The report for 16–22 June 2026 has been generated and is ready to download.", time: "2 days ago", read: true },
  ],

  // Monthly network totals, Jul 2025 – Jun 2026 (end-of-month counts; appointments and reports are per month).
  growth: {
    months: ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec", "Jan", "Feb", "Mar", "Apr", "May", "Jun"],
    patients: [6120, 6640, 7180, 7710, 8240, 8790, 9310, 9880, 10470, 11120, 11790, 12480],
    doctors: [512, 538, 566, 597, 621, 652, 684, 713, 748, 781, 812, 842],
    hospitals: [52, 55, 58, 61, 64, 67, 70, 73, 76, 79, 82, 84],
    labs: [98, 103, 109, 114, 119, 125, 131, 137, 142, 147, 152, 156],
    appointments: [5210, 5640, 6020, 6480, 6910, 7340, 8120, 9040, 10210, 11030, 12460, 13780],
    reports: [2410, 2620, 2840, 3010, 3220, 3460, 3690, 3920, 4180, 4390, 4610, 4880],
  },
  funnel: [
    { stage: "Applications started", value: 412 },
    { stage: "Documents uploaded", value: 318 },
    { stage: "Verification passed", value: 241 },
    { stage: "Approved & live", value: 229 },
  ],
  adoption: [
    { feature: "Wearable vitals sync", pct: 64 },
    { feature: "Lab reports in app", pct: 58 },
    { feature: "Teleconsultation", pct: 41 },
    { feature: "Digital prescriptions", pct: 37 },
    { feature: "Prevntiv SI insights", pct: 33 },
    { feature: "Family access sharing", pct: 18 },
  ],
  admins: [
    { name: "Nisha Verma", email: "nisha.verma@prevntiv.in", role: "Super admin", lastActive: "Active now" },
    { name: "SysAdmin_01", email: "ops@prevntiv.in", role: "Operations", lastActive: "12 mins ago" },
    { name: "Karthik Iyer", email: "karthik.iyer@prevntiv.in", role: "Compliance", lastActive: "Yesterday" },
  ],
};
