import type { ServiceCategory } from "./chart";

/** DEMO LISTS to pick from. Replace with terminology searches (ICD-10 / SNOMED, the order and drug catalogues). */
export const CONDITION_CATALOG: { name: string; code: string }[] = [
  { name: "Gastro-oesophageal reflux disease", code: "K21.9" },
  { name: "Gastritis", code: "K29.70" },
  { name: "Irritable bowel syndrome", code: "K58.9" },
  { name: "Constipation", code: "K59.00" },
  { name: "Acute pancreatitis", code: "K85.90" },
  { name: "Gastrointestinal haemorrhage", code: "K92.2" },
  { name: "Gallstones", code: "K80.20" },
  { name: "Acute appendicitis", code: "K35.80" },
  { name: "Cirrhosis of liver", code: "K74.60" },
  { name: "Non-alcoholic steatohepatitis", code: "K75.81" },
  { name: "Chronic hepatitis B", code: "B18.1" },
  { name: "Jaundice", code: "R17" },
  { name: "Dehydration", code: "E86.0" },
  { name: "Essential hypertension", code: "I10" },
  { name: "Type 2 diabetes mellitus", code: "E11.9" },
];

/** Examination findings offered, by where the doctor looks. */
export const FINDING_CATALOG: { group: "general" | "abdomen"; names: string[] }[] = [
  { group: "general", names: ["Jaundice", "Pallor", "Pedal oedema", "Spider naevi", "Flapping tremor"] },
  { group: "abdomen", names: ["Epigastric tenderness", "Right upper quadrant tenderness", "Distension", "Enlarged liver", "Enlarged spleen", "Free fluid (ascites)", "Guarding"] },
];

export const SERVICE_CATALOG: { name: string; category: ServiceCategory }[] = [
  { name: "Complete blood count", category: "laboratory" },
  { name: "Liver function test", category: "laboratory" },
  { name: "Renal function test", category: "laboratory" },
  { name: "Serum amylase and lipase", category: "laboratory" },
  { name: "Fasting blood glucose", category: "laboratory" },
  { name: "Hepatitis B surface antigen", category: "laboratory" },
  { name: "Stool routine examination", category: "laboratory" },
  { name: "Ultrasound abdomen", category: "imaging" },
  { name: "CT abdomen", category: "imaging" },
  { name: "X-ray chest", category: "imaging" },
  { name: "FibroScan", category: "imaging" },
  { name: "Upper GI endoscopy", category: "procedure" },
  { name: "Colonoscopy", category: "procedure" },
  { name: "ERCP", category: "procedure" },
  { name: "ECG", category: "procedure" },
];

export const MEDICATION_CATALOG: string[] = [
  "Pantoprazole 40 mg tablet",
  "Pantoprazole 40 mg injection",
  "Rabeprazole 20 mg tablet",
  "Ondansetron 4 mg tablet",
  "Ondansetron 4 mg injection",
  "Domperidone 10 mg tablet",
  "Drotaverine 80 mg tablet",
  "Sucralfate suspension",
  "Lactulose syrup",
  "Ursodeoxycholic acid 300 mg tablet",
  "Rifaximin 550 mg tablet",
  "Paracetamol 650 mg tablet",
  "Paracetamol 1 g infusion",
  "Ceftriaxone 1 g injection",
  "Metronidazole 500 mg infusion",
  "Ringer lactate 500 ml",
  "Normal saline 500 ml",
];
