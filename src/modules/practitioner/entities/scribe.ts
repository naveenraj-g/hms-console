import type { Finding, HabitValues, Prescription, Priority, ServiceCategory, VitalValues } from "./chart";

/**
 * DEMO: what the AI scribe "hears" and fills in. The conversation is spoken in English or Tamil (picked at random for
 * each encounter, whatever language the screen is in, as in a real clinic), while everything the scribe writes down, the
 * note and the coded items, is in English like the rest of the record. The coded items are the same kind of data the pick
 * lists hold (`catalog.ts`). When a real speech and extraction service exists, it returns exactly this shape and the doctor
 * still reviews it before completing the visit.
 */
export const SCRIBE_PLAN = {
  vitals: { systolic: 122, diastolic: 80, pulse: 76 } satisfies VitalValues,
  findings: [
    { name: "Epigastric tenderness", presence: "present", note: "" },
    { name: "Jaundice", presence: "absent", note: "" },
    { name: "Enlarged liver", presence: "absent", note: "" },
    { name: "Distension", presence: "absent", note: "" },
  ] satisfies Finding[],
  habits: { alcohol: { answer: "occasional", note: "" }, smoking: { answer: "never", note: "" } } satisfies HabitValues,
  diagnoses: [
    { item: { name: "Gastro-oesophageal reflux disease", code: "K21.9" }, certainty: "provisional" as const },
    { item: { name: "Gastritis", code: "K29.70" }, certainty: "provisional" as const },
  ],
  orders: [
    { item: { name: "Liver function test", category: "laboratory" as ServiceCategory }, priority: "routine" as Priority },
    { item: { name: "Ultrasound abdomen", category: "imaging" as ServiceCategory }, priority: "routine" as Priority },
  ],
  medicines: [{ name: "Pantoprazole 40 mg tablet", dose: "1 tablet", frequency: "OD", route: "oral", food: "before", days: 14 }] satisfies Prescription[],
};

export type ScribeLine = { who: "doctor" | "patient"; text: string };
export type ScribeLanguage = "en" | "ta";
export const SCRIBE_LANGUAGE_NAMES: Record<ScribeLanguage, string> = { en: "English", ta: "தமிழ்" };

/** The scripted conversation, in each language. Same content, same order, so the scribe picks up the same things. */
export const SCRIBE_DIALOGS: Record<ScribeLanguage, ScribeLine[]> = {
  en: [
    {
      who: "doctor",
      text: "Good morning. What brings you in today?",
    },
    {
      who: "patient",
      text: "Doctor, I have a burning pain in my upper stomach for about two weeks, mostly after meals and at night.",
    },
    {
      who: "doctor",
      text: "Any vomiting, black stools or yellowing of the eyes?",
    },
    {
      who: "patient",
      text: "No vomiting, no black stools. Sometimes sour water comes up into my throat.",
    },
    {
      who: "doctor",
      text: "Do you drink alcohol or smoke?",
    },
    {
      who: "patient",
      text: "I drink occasionally at weekends. I don't smoke.",
    },
    {
      who: "doctor",
      text: "Let me examine you. Blood pressure is 122 over 80, pulse 76. There is tenderness in the upper middle abdomen. No jaundice, and the liver is not enlarged.",
    },
    {
      who: "patient",
      text: "Is it serious, doctor?",
    },
    {
      who: "doctor",
      text: "It looks like acid reflux with gastritis. I will start pantoprazole before food for fourteen days, and send a liver function test and an ultrasound of the abdomen.",
    },
    {
      who: "patient",
      text: "Thank you. Should I avoid anything?",
    },
    {
      who: "doctor",
      text: "Avoid spicy food and late meals, and come back for review after two weeks.",
    },
  ],
  ta: [
    {
      who: "doctor",
      text: "வணக்கம். இன்று என்ன பிரச்சினை?",
    },
    {
      who: "patient",
      text: "டாக்டர், இரண்டு வாரமாக மேல் வயிற்றில் எரிச்சலுடன் வலி இருக்கிறது, பெரும்பாலும் சாப்பிட்ட பிறகும் இரவிலும்.",
    },
    {
      who: "doctor",
      text: "வாந்தி, கருப்பு மலம் அல்லது கண்கள் மஞ்சளாவது உண்டா?",
    },
    {
      who: "patient",
      text: "வாந்தி இல்லை, கருப்பு மலம் இல்லை. சில நேரம் புளிப்பு நீர் தொண்டை வரை வருகிறது.",
    },
    {
      who: "doctor",
      text: "மது அருந்துவீர்களா அல்லது புகைப்பிடிப்பீர்களா?",
    },
    {
      who: "patient",
      text: "வார இறுதியில் எப்போதாவது மது அருந்துவேன். புகைப்பிடிக்க மாட்டேன்.",
    },
    {
      who: "doctor",
      text: "பரிசோதிக்கிறேன். இரத்த அழுத்தம் 122/80, நாடி 76. மேல் நடு வயிற்றில் வலி உள்ளது. மஞ்சள் காமாலை இல்லை, கல்லீரல் பெரிதாகவில்லை.",
    },
    {
      who: "patient",
      text: "இது தீவிரமானதா, டாக்டர்?",
    },
    {
      who: "doctor",
      text: "இது அமில பின்னோட்டத்துடன் இரைப்பை அழற்சி போல் தெரிகிறது. பதினான்கு நாட்கள் உணவுக்கு முன் பாண்டோபிரசோல் தொடங்குகிறேன், கல்லீரல் செயல்பாட்டு பரிசோதனையும் வயிற்று அல்ட்ராசவுண்டும் அனுப்புகிறேன்.",
    },
    {
      who: "patient",
      text: "நன்றி. நான் எதையாவது தவிர்க்க வேண்டுமா?",
    },
    {
      who: "doctor",
      text: "காரமான உணவையும் இரவு நேர உணவையும் தவிர்க்கவும், இரண்டு வாரம் கழித்து மீண்டும் வாருங்கள்.",
    },
  ],
};

export const SCRIBE_NOTE = {
  subjective:
    "Two weeks of burning upper abdominal pain, worse after meals and at night, with acid regurgitation. No vomiting, black stools or jaundice. Occasional alcohol at weekends; does not smoke.",
  objective: "BP 122/80 mmHg, pulse 76/min. Epigastric tenderness. No jaundice. Liver not enlarged. Abdomen not distended.",
  assessment: "Gastro-oesophageal reflux disease with probable gastritis.",
  plan: "Pantoprazole 40 mg before food for 14 days. Liver function test and ultrasound abdomen. Avoid spicy food and late meals. Review in 2 weeks.",
};

/** Seconds between two lines of the conversation appearing. */
export const SCRIBE_LINE_SECONDS = 2;
