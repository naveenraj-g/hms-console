export type AppointmentStatus = "pending" | "completed" | "cancelled";

export interface PortalAppointment {
  id: string;
  date: string;
  time: string;
  duration: string;
  doctor: string;
  specialty: string;
  reason: string;
  status: AppointmentStatus;
  intakeSummary: string;
  doctorNotes: string;
  orders: {
    id: string;
    name: string;
    status: "open" | "completed";
    uploadedFile?: string;
  }[];
}

export interface PortalDoctor {
  id: string;
  name: string;
  initials: string;
  specialty: string;
  clinic: string;
  mode: string;
  languages: string[];
  slots: string[];
}

export const SAMPLE_PATIENT_PROFILE = {
  firstName: "Aarav",
  lastName: "Kulkarni",
  dob: "1994-08-22",
  gender: "male",
  mobile: "+91 98204 51739",
  altMobile: "+91 98204 51740",
  email: "aarav.kulkarni@example.com",
  altEmail: "",
  street: "14 Koregaon Park, Lane 5",
  city: "Pune",
  state: "Maharashtra",
  postalCode: "411001",
};

export const SAMPLE_APPOINTMENTS: PortalAppointment[] = [
  {
    id: "apt-201",
    date: "2026-12-27",
    time: "09:15 AM",
    duration: "30 min",
    doctor: "Dr. Neha Deshmukh",
    specialty: "Internal Medicine",
    reason: "Recurring migraine and neck stiffness",
    status: "completed",
    intakeSummary:
      "Patient reports throbbing unilateral headaches 2–3 times per week over the past month, worse after long screen hours.",
    doctorNotes:
      "Tension-migraine overlap. Advised ergonomic breaks, hydration, sumatriptan 50 mg PRN, and baseline vitamin D / B12 panel.",
    orders: [
      { id: "ord-21", name: "Vitamin D (25-OH) & B12 Panel", status: "open" },
      { id: "ord-22", name: "Fasting Lipid & HbA1c", status: "open" },
    ],
  },
  {
    id: "apt-202",
    date: "2027-01-06",
    time: "05:30 PM",
    duration: "20 min",
    doctor: "Dr. Siddharth Nair",
    specialty: "Pulmonology",
    reason: "Seasonal wheezing & spirometry review",
    status: "pending",
    intakeSummary: "Mild nocturnal cough during winter mornings; using budesonide inhaler as needed.",
    doctorNotes: "Scheduled video consultation — awaiting visit.",
    orders: [],
  },
  {
    id: "apt-203",
    date: "2026-12-11",
    time: "03:00 PM",
    duration: "30 min",
    doctor: "Dr. Priya Krishnan",
    specialty: "Ophthalmology",
    reason: "Routine annual eye & retinal check",
    status: "completed",
    intakeSummary: "Mild eye strain while reading; no blurred vision or floaters.",
    doctorNotes: "Visual acuity 6/6 OU with current prescription. Prescribed lubricating eye drops.",
    orders: [{ id: "ord-23", name: "Refraction & IOP Summary", status: "completed", uploadedFile: "eye-exam-dec11.pdf" }],
  },
  {
    id: "apt-204",
    date: "2027-01-12",
    time: "11:00 AM",
    duration: "25 min",
    doctor: "Dr. Rohan Verma",
    specialty: "Orthopedics",
    reason: "Left shoulder mobility assessment",
    status: "pending",
    intakeSummary: "Mild soreness on overhead lifting since 2 weeks.",
    doctorNotes: "Scheduled in-person visit — awaiting consultation.",
    orders: [],
  },
  {
    id: "apt-205",
    date: "2026-11-18",
    time: "01:45 PM",
    duration: "20 min",
    doctor: "Dr. Sunita Mehta",
    specialty: "ENT",
    reason: "Sinus congestion follow-up",
    status: "completed",
    intakeSummary: "Resolved nasal congestion after saline rinse course.",
    doctorNotes: "Symptoms resolved; continue steam inhalation as needed.",
    orders: [],
  },
  {
    id: "apt-206",
    date: "2026-11-05",
    time: "04:15 PM",
    duration: "20 min",
    doctor: "Dr. Neha Deshmukh",
    specialty: "Internal Medicine",
    reason: "Travel vaccination consult",
    status: "cancelled",
    intakeSummary: "Pre-travel immunization check.",
    doctorNotes: "Rescheduled by patient.",
    orders: [],
  },
  {
    id: "apt-207",
    date: "2026-11-02",
    time: "10:00 AM",
    duration: "30 min",
    doctor: "Dr. Ananya Bose",
    specialty: "Dermatology",
    reason: "Skin allergy patch review",
    status: "completed",
    intakeSummary: "Follow-up on contact allergy test.",
    doctorNotes: "No new flare-ups; continue gentle cleanser.",
    orders: [{ id: "ord-24", name: "Patch Test Panel", status: "open" }],
  },
  {
    id: "apt-208",
    date: "2026-10-21",
    time: "05:00 PM",
    duration: "30 min",
    doctor: "Dr. Siddharth Nair",
    specialty: "Pulmonology",
    reason: "Baseline spirometry & allergy screen",
    status: "completed",
    intakeSummary: "Annual asthma control check.",
    doctorNotes: "FEV1 normal; continue preventive inhaler.",
    orders: [{ id: "ord-25", name: "Pulmonary Function Test", status: "completed", uploadedFile: "pft-oct21.pdf" }],
  },
  {
    id: "apt-209",
    date: "2026-10-09",
    time: "11:30 AM",
    duration: "30 min",
    doctor: "Dr. Rohan Verma",
    specialty: "Orthopedics",
    reason: "Post-run ankle sprain assessment",
    status: "completed",
    intakeSummary: "Mild swelling after trail run.",
    doctorNotes: "Grade 1 sprain; advised RICE and ankle brace.",
    orders: [{ id: "ord-26", name: "Ankle X-Ray (AP/Lateral)", status: "open" }],
  },
  {
    id: "apt-210",
    date: "2026-09-24",
    time: "04:30 PM",
    duration: "30 min",
    doctor: "Dr. Priya Krishnan",
    specialty: "Ophthalmology",
    reason: "Contact lens fitting check",
    status: "completed",
    intakeSummary: "Annual lens power check.",
    doctorNotes: "Stable power; cleared for daily disposables.",
    orders: [],
  },
];

export const SAMPLE_MONTHLY_STATS = [
  { month: "Jul", booked: 1, completed: 1 },
  { month: "Aug", booked: 2, completed: 2 },
  { month: "Sep", booked: 1, completed: 1 },
  { month: "Oct", booked: 3, completed: 2 },
  { month: "Nov", booked: 2, completed: 1 },
  { month: "Dec", booked: 2, completed: 2 },
  { month: "Jan", booked: 2, completed: 0 },
];

export const SAMPLE_DOCTORS: PortalDoctor[] = [
  {
    id: "doc-11",
    name: "Dr. Neha Deshmukh",
    initials: "ND",
    specialty: "Internal Medicine",
    clinic: "Sahyadri Specialty Wing",
    mode: "Video & In-person",
    languages: ["English", "Marathi", "Hindi"],
    slots: ["09:15 AM", "11:00 AM", "03:30 PM", "05:15 PM"],
  },
  {
    id: "doc-12",
    name: "Dr. Siddharth Nair",
    initials: "SN",
    specialty: "Pulmonology",
    clinic: "Respiratory Care Unit",
    mode: "Video Consultation",
    languages: ["English", "Hindi"],
    slots: ["10:30 AM", "01:00 PM", "05:30 PM"],
  },
  {
    id: "doc-13",
    name: "Dr. Priya Krishnan",
    initials: "PK",
    specialty: "Ophthalmology",
    clinic: "Vision & Laser Center",
    mode: "In-person",
    languages: ["English", "Tamil"],
    slots: ["09:45 AM", "12:15 PM", "03:00 PM"],
  },
  {
    id: "doc-14",
    name: "Dr. Rohan Verma",
    initials: "RV",
    specialty: "Orthopedics",
    clinic: "Sports & Spine Clinic",
    mode: "Video & In-person",
    languages: ["English", "Hindi"],
    slots: ["11:00 AM", "02:30 PM", "04:45 PM"],
  },
];
