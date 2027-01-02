# How the clinic's lists work (tests, scans, medicines): the whole picture

This is the map. It explains what data exists, where it lives, how the console uses it, how the Indian context is set, how things are grouped, and what is covered and what is not. It only describes what runs today.

Read with these (each has a narrower job):

| Document | What it is for |
|---|---|
| this file | The whole picture, end to end, for tests, scans and medicines. Start here. |
| [`clinic-lists.md`](./clinic-lists.md) | The limit of the terminology database (why a console config file exists) and the plan to make lists dynamic. |
| [`../laboratory/lab-definitions.md`](../laboratory/lab-definitions.md) | The laboratory's definitions (ActivityDefinition, SpecimenDefinition, ObservationDefinition) and the prices: what the files are, how they are loaded, how the lab and billing read them. |
| [`../laboratory/service-request-catalogue.md`](../laboratory/service-request-catalogue.md) | The list of tests and scans itself, and the questions for the clinic. |
| [`../agent-terminology/README.md`](../agent-terminology/README.md) | How the AI agent searches and checks codes. Not part of the doctor's pickers. |
| `fhir-server/data/Kumaran/README.md`, `medications/README.md` | The files on the FHIR server side, the sheet, the build and the seed. |

## 1. Three kinds of data, kept apart

Most confusion comes from mixing these three. They look similar but do different jobs.

1. **Code lists (FHIR `ValueSet`)**. They say WHICH codes the doctor may pick. They live in the terminology database of the FHIR server (`terminology_code_system`, `terminology_concept`, `terminology_concept_synonym`, value set tables) and the console reads them by canonical URL through the gateway (`expandTerminologyValueSetByUrl`). Example: "the 50 tests and scans", "the 87 medicines".
2. **Clinic master data (FHIR resources)**. They say WHAT a test or medicine is, and what it costs. They are ordinary FHIR resources, stored and served like any record: `ActivityDefinition` (a test), `SpecimenDefinition` (a tube), `ObservationDefinition` (a result value), `ChargeItemDefinition` (a price, FHIR R5), `Medication` (a medicine). The laboratory, the billing desk and the pharmacy READ them. Administration has screens to edit them.
3. **Console config (two JSON files)**. They say HOW a code looks on screen: the clinic's everyday name, search words and brand names, the group it is shown under, and for tests the kind (lab or imaging). They live in `hms-console/src/modules/shared/config/` and exist only because the terminology database cannot store these per list (see `clinic-lists.md`).

```
 fhir-server/data/Kumaran                                  hms-console
 ------------------------                                  -----------
 ValueSet-*.json ------ terminology loader -----> terminology DB  --gateway--> pickers (code list)
 formulary.csv --build.py--> ValueSet + Medication + charge files      \
 definitions/*.json ---- seed.py ---------------> FHIR resources ------gateway--> lab, billing, pharmacy, admin
 picker.json (from build.py) ------------------------------------------ copy --> config/medications.json
 (written by hand) ---------------------------------------------------------> config/orderable-services.json
```

The doctor's screen joins 1 and 3: the code list decides what is on the list, the config decides the name, the group and the order it is shown in. Lab, billing and pharmacy join 1 (a code) with 2 (the definition found by that code).

## 2. Tests and scans (ServiceRequest)

### 2.1 What exists

| Thing | Where | Size |
|---|---|---|
| Value sets `kumaran-pathology-tests`, `kumaran-imaging-studies`, and both together `kumaran-orderable-services` | `fhir-server/data/Kumaran/ValueSet-*.json`, written by hand | 40 lab tests and panels, 10 imaging studies, 50 together |
| Codes | LOINC (`http://loinc.org`) only. No code system of our own | every code was read from the loaded LOINC table: it exists, is ACTIVE or TRIAL, appears once |
| One `ActivityDefinition` per test or scan | `definitions/activity-definitions/test-*.json` | 50 |
| `SpecimenDefinition` (the kinds of tube or container) | `definitions/specimen-definitions/spec-*.json` | 7: serum, EDTA blood, citrate plasma, fluoride plasma, urine, stool, tissue in formalin |
| `ObservationDefinition` (one per result value) | `definitions/observation-definitions/obs-*.json` | 71 |
| `ChargeItemDefinition` (the price) | `definitions/charge-item-definitions/charge-<test>.json` | 50, one per test (see section 3.5 for the 87 medicine prices) |
| Console config | `shared/config/orderable-services.json` | 14 groups, the same 50 codes |

The combined value set repeats the codes of the other two, because the loader skips `include.valueSet`. Keep the three files in step.

### 2.2 Every code carries words, not just a code

Each concept in the value sets has two `designation` entries in English:

- **Synonym**: the everyday name ("Liver function test" for LOINC's "Hepatic function 2000 panel - Serum or Plasma").
- **Definition**: one plain sentence on what the test is for.

The loader stores the Definition in `terminology_concept.definition` and each Synonym in `terminology_concept_synonym`, and rebuilds the concept's search text from name, definition and synonyms. The descriptions are written by us, not by LOINC, and a doctor of the clinic should review them.

### 2.3 What the doctor sees and what is saved

1. The test form (`practitioner/client/consultation/item-form.tsx`) shows `OrderablePicker`. It calls `GET /api/terminology/orderable?kind=&q=`. The server (`shared/server/terminology/orderable-services.ts`) reads the WHOLE value set (tens of codes, at most 2000) through `expandWholeValueSet`, joins each code with the config entry, filters by what was typed and sorts by the config's group order. The browser never names a value set: the URL comes from the config on the server.
2. Search matches the everyday name, the search words from the config (`lft`, `sgot sgpt`, `kft`, `usg`...), LOINC's name and the code. Every typed word must match.
3. A browse dialog (`orderable-browse-dialog.tsx`) shows the groups with tick boxes, so several tests are ordered at once.
4. The doctor can also type a test that is not on the list: it is then saved as plain text, with no code.
5. Picking a test fills: the everyday name (`display`), the LOINC code (`display_code`), LOINC's own name (`display_official`), and the category from the test's kind (`orderableCategory`). The category box is filled in for the doctor; it is still a picker (HL7 `servicerequest-category`), so it can be changed.
6. The HMS server (`hms-server/app/services/consultation_note/fhir_mapping.py`, `service_request`) writes the FHIR `ServiceRequest`:
   - `code.coding`: `http://loinc.org`, the code, and LOINC's name as `display`; `code.text`: the everyday name.
   - `category`: SNOMED CT, `108252007` "Laboratory procedure" or `363679005` "Imaging" (the system is fixed on the server, the code comes from the picked test).
   - `priority`: a code from HL7 `request-priority` (routine, urgent, asap, stat), chosen with `ConceptPicker` on `ServiceRequest.priority`.
7. A lab order exists only after the doctor presses "Save to patient record".

### 2.4 What happens after the order (who reads which data)

| Step | Reads | How it finds it |
|---|---|---|
| Laboratory decides the desk | the `ServiceRequest.category` code | `363679005` means Radiology; everything else, or no category, is Pathology |
| Laboratory accepts or declines | the order | writes a `Task` |
| Sample step | `SpecimenDefinition` | `LabWorkGraphqlService.read`: finds the test's `ActivityDefinition` by `identifier=http://loinc.org|<code>` (R4 has no `code` search on it), then reads its definitions in one aliased request |
| Result step | `ObservationDefinition`s | rows, units, decimals and reference ranges (by sex) |
| Billing | `ChargeItemDefinition` | order code -> ActivityDefinition (same identifier) -> the price whose `instance` is that test |

So the LOINC code on the order is the key that joins the doctor's order, the lab's template and the price. If an order was typed as plain text (no code), the lab falls back to the built-in demo list in `laboratory/entities/tests.ts` and billing shows "No price set". The full lab story is in [`../laboratory/lab-definitions.md`](../laboratory/lab-definitions.md).

### 2.5 Grouping of tests

Groups exist only for the screen. They are NOT stored in FHIR.

- Pathology (10 groups): liver, pancreas, kidney, sugar and lipids, blood counts, clotting, infections and antibodies, tumour markers, urine and stool, biopsy.
- Imaging (4 groups): FibroScan, ultrasound, X-ray, CT scan.
- A group holds codes in the order they are shown (`groups[].codes[]` in `orderable-services.json`). A group has a `kind` (`pathology` or `imaging`). The kind gives the category that goes on the order.
- The group's heading is a translation key (`messages/<locale>/shared/orderable.json`, `orderable.groups.*`, in English, Hindi and Tamil). Test names are not translated.
- The `topic` on an `ActivityDefinition` ("Biochemistry") is a different, lab-side label. It is not what the picker groups by.
- A code that is in the value set but missing from the config still shows, ungrouped and last, under LOINC's name. A code only in the config never shows.

## 3. Medicines (MedicationRequest)

### 3.1 What exists

| Thing | Where | Size |
|---|---|---|
| The sheet | `fhir-server/data/Kumaran/medications/formulary.csv` | one row per medicine: ingredients and strength, form, route, ATC class, group, class, use, brands, code columns |
| Value set `kumaran-medications` | `ValueSet-kumaran-medications.json`, MADE from the sheet | 87 codes: 69 RxNorm, 18 SNOMED CT |
| One `Medication` per row | `definitions/medications/med-<id>.json`, MADE | 87 (code, form, ingredient and strength) |
| One `ChargeItemDefinition` per medicine | `definitions/charge-item-definitions/charge-med-<id>.json`, MADE from `prices.csv` | 87 |
| `picker.json` | MADE | copy to `hms-console/src/modules/shared/config/medications.json` |
| Console config | `shared/config/medications.json`, GENERATED, never edited by hand | 14 groups |

The build is `scripts/kumaran_medications/build.py` (`just kumaran-medications-build`). Rows for which no code was found (`esomeprazole-domperidone`, `itopride-50-tablet`, `oral-rehydration-salts`, `methylcobalamin-1500-tablet`) are listed by the build and left out; a doctor can still type them as free text.

### 3.2 Where the codes come from (found, never typed)

The build looks each row up in the terminology database and writes the result into the sheet:

1. **RxNorm** when it has that exact medicine, strength and form (69 rows).
2. **SNOMED CT** otherwise (18 rows): the exact product when SNOMED has it, otherwise the product with the same ingredients, and the strength stays in the `Medication` resource and the name.
3. Nothing found: the row is left out (above).

RxNorm is a US list. It has no Indian brands and not every Indian combination. That is why brand names are synonyms and SNOMED CT is the second source. A code system of our own was not made: a made-up code system makes the FHIR server ask an outside terminology service and the save can time out.

### 3.3 Brands and names (the Indian part of medicines)

- **Brands** (Pantocid, Razo, Omez, Famocid, ...) come from the `brands` column. They are stored as synonyms of the concept, AFTER any synonyms the code system already has. That is why the console config also keeps them: a SNOMED concept arrives with SNOMED's own synonyms first, so "the clinic's name" cannot be told apart in the terminology database.
- The clinic's own name for a medicine ("Pantoprazole 40 mg tablet (delayed release)") is `name` in `medications.json`. The code system's own wording is `officialName`, and it goes on the coding.
- `us_name` in the sheet covers names RxNorm spells differently (paracetamol is "acetaminophen", ursodeoxycholic acid is "ursodiol").
- The brand names are from memory and must be checked against the clinic's stock.

### 3.4 What the doctor sees and what is saved

1. `MedicationPicker` calls `GET /api/terminology/medications?q=`. `searchMedications` reads the whole value set, joins each concept with `medications.json` (`toMedicationConcept`), filters (`matchesMedication`: every word in the name, a brand, the official name or the one-line use; the bare code is not searched as text) and ranks (`medicationRank`: a name or brand that IS the text first, then one that starts with it, then a word that starts with it, then contains). With no text, the config's order is used (group by group).
2. Picking a medicine fills `display` (clinic name), `display_code`, `display_system` (RxNorm or SNOMED CT URL) and `display_official`, and starts the dose unit as tablet or capsule when the name says so.
3. The dosage is numbers and codes, not a sentence (`MedicineFields`, rules and lists in `practitioner/entities/medicine-dosage.ts`):

| Part | Where the allowed values come from |
|---|---|
| dose unit | a short list in code: tablet, capsule, ml, mg, g, drop, puff, sachet, teaspoon, unit |
| route | 13 usual routes with real SNOMED CT codes, in code (HL7's route value set is a SNOMED hierarchy the terminology holds only as its root) |
| how often | times per period; period unit from HL7 UnitsOfTime (h, d, wk, mo) |
| when to take it | HL7 EventTiming codes (morning, afternoon, evening, night, on waking, bedtime, and before, after or with breakfast, lunch, dinner or any meal), several allowed, stored comma separated |
| for how long | d, wk, mo |
| priority, course of therapy | the terminology service, HL7 value sets bound to `MedicationRequest.priority` and `courseOfTherapyType`, through `ConceptPicker` |
| total to give | worked out as dose x times per day x days until the doctor types their own |

4. The HMS server (`fhir_mapping.py`, `medication_request`, `_med_code`) writes `medicationCodeableConcept` (coding with `display_official`, text is the clinic name; text only when typed), `dosageInstruction[0]` (text built from the numbers, `timing.repeat` with `when`, `doseAndRate.doseQuantity`, `route`, `asNeededBoolean`), `dispenseRequest.quantity`, `priority`, `courseOfTherapyType`, category `outpatient` or `inpatient` (HL7 `medicationrequest-category`, chosen by whether the note belongs to a stay).

### 3.5 Who reads what afterwards

- **Pharmacy** reads the MedicationRequest, and the pharmacist decides the quantity (`MedicationDispense`).
- **Billing** finds the price of ONE unit by the medicine's code: the price file carries `<system>|<code>` as an identifier (for example `http://www.nlm.nih.gov/research/umls/rxnorm|105352`), found in one request (`readMedicinePrices`). The unit comes from the price line's name ("Price per tablet"). Amount = unit price x the dispense's units.
- **Nurse medication chart** works from the MedicationRequest's `timing.repeat` (the doctor's `when` codes become parts of the day).
- **The `Medication` resources (87)** are the clinic's medicine catalogue (managed in Administration, Medications). The MedicationRequest does NOT point at them: it carries the code directly, and the price is found by code, not by reference. The `Medication` resource is the place for form and ingredient strength.

### 3.6 Grouping of medicines

14 groups (`group` column in the sheet, then `medications.json`): acid and stomach; nausea and motility; cramps and spasm; bowel and stools; liver and bile; heart and fluid balance; hepatitis B and C; infections; inflammatory bowel and steroids; pancreas and digestion; vitamins and minerals; pain and fever; diabetes and cholesterol; fluids and injections. Headings are translation keys (`messages/<locale>/shared/medications.json`, `medications.groups.*`, in English, Hindi and Tamil). The group is not stored in FHIR. Each concept also carries a one-line use ("Proton pump inhibitor (ATC A02BC02): reduces stomach acid...") as its Definition, and the ATC code is in that sentence.

## 4. The Indian context: what is set and where

| Aspect | How it is handled today |
|---|---|
| Everyday names | Tests: the clinic's names ("Liver function test", "AST (SGOT)", "Renal function test") are the Synonym designation and `name` in the config; LOINC's long name is kept as the official name on the coding. |
| Search words doctors use | `aliases` per test in `orderable-services.json`: LFT, KFT and RFT, SGOT and SGPT, USG, CBC, HbA1c, BUN, ALP, jaundice, tsb... |
| Indian brands | Synonyms of each medicine (`brands` column), and `brands` in `medications.json` (Pantocid, Pan 40, Razo, Omez, Nexpro, Famocid, ...). Searching a brand finds the generic. |
| Jurisdiction | `jurisdiction` India (`urn:iso:std:iso:3166|IN`) on every ActivityDefinition and ChargeItemDefinition. |
| Money | Rupees (`INR`) in every price. Prices are DRAFT values typical of private Indian diagnostic centres and pharmacies. The clinic's own rates replace them. |
| Units and ranges | Result units are UCUM (g/dL, U/L, mg/dL, 10*3/uL) and shown readable; reference ranges are typical adult values, with separate male and female ranges where they differ. Replace with the lab's own analyser values. |
| Disease pattern | The list is written for a gastro and liver clinic: liver panel, amylase and lipase, hepatitis B and C, H. pylori, AFP, CA 19-9, FibroScan, biopsy. |
| Language | The screen headings of groups are in English, Hindi and Tamil. Test names, brand names and medicine names are in English only. Hindi and Tamil are first drafts and need a native reviewer. |
| Code systems | LOINC, SNOMED CT (US edition) and RxNorm (US) are what the lists use; the fhir-server also has a loader for ICD-10-CM (the US version), which no screen uses yet. There is no Indian national code system here. Brands are the bridge for medicines. |

Where to change it: wording and brands in the sheet or the three value set files and the config; prices in the price files or in Administration; ranges in the ObservationDefinitions.

## 5. What is covered, and what is not

| Element | Source of the allowed values | Status |
|---|---|---|
| `ServiceRequest.code` (test or scan) | clinic value set, LOINC | covered, picked; free text still allowed |
| `ServiceRequest.category` | SNOMED CT, follows from the test's kind; HL7 `servicerequest-category` for a typed test | covered |
| `ServiceRequest.priority` | HL7 `request-priority` | covered |
| `MedicationRequest.medication` | clinic value set, RxNorm or SNOMED CT | covered, picked; free text still allowed |
| Dose, period unit, duration, route, when | short lists in code (HL7 and SNOMED codes) | covered, not from the terminology DB |
| `MedicationRequest.priority`, `courseOfTherapyType` | HL7 value sets via the terminology service | covered |
| Sample (tube) and result values of a test | `SpecimenDefinition`, `ObservationDefinition` (FHIR resources) | covered for the 50 listed tests |
| Price of a test or medicine | `ChargeItemDefinition` | covered, draft numbers |
| Specimen type typed by the technician | `Specimen.type` terminology picker (text saved) | covered |
| Imaging modality | DICOM codes (US, CT, DX, MR) | covered |
| Diagnosis (Condition) | none: plain text | NOT coded (no ICD-10 picker yet) |
| Examination findings, habits | none: plain text | NOT coded |
| Vitals and nurse rounds | text-only codes (a made-up coding makes the FHIR server ask an outside terminology server and the write times out) | NOT coded (no LOINC yet) |
| Result flag (H, L, A) | text only | not coded |
| Procedures (endoscopy, ERCP) | not on any list | not built |

**Nothing enforces a list.** A code outside the value set is not refused when a note is saved. The HMS server only checks that a medicine's code system is RxNorm or SNOMED CT. (The gateway's `validateCodeInValueSet` exists for a future check.)

## 6. How to change a list

Always from the `fhir-server` folder unless noted. Load order matters: LOINC first, then value sets, then definitions.

**Add or change a test or scan**
1. Add the code to the two small value set files and the combined one (keep the three in step), with both `designation`s.
2. Add its `ActivityDefinition`, the `ObservationDefinition`s and a `SpecimenDefinition` if it needs a new tube, and its `charge-<test>.json`, together. The seed stops if a test has no price or a price has no test.
3. `just terminology-kumaran-valuesets`, then `just kumaran-definitions-seed --dry-run`, then `just kumaran-definitions-seed` (add `--update` to change existing ones). On the VPS: `just vps-seed-kumaran ...`.
4. In the console add the code to `orderable-services.json` (group, everyday name, search words). Deploy the console.

**Change prices**: edit `amount.value` in the file and run the seed with `--update`, or edit the price in Administration (Charge item definitions).

**Add or change a medicine**: edit `formulary.csv` (and `prices.csv`), run `just kumaran-medications-build --write-codes --console ../hms-console/src/modules/shared/config/medications.json`, commit the sheet and all generated files together, then run the value set load and the definitions seed, and deploy the console.

**New clinic list (for example diagnoses)**: it needs a new value set, a new config file and a new picker in the console today. That is the cost the plan in `clinic-lists.md` removes.

## 7. Known limits (short)

- Two copies of the same codes (value set and console config), deployed separately. Medicines are generated from one sheet so they cannot drift; tests are edited by hand in both places.
- The clinic cannot edit a list, a name, a brand or a group without a developer.
- The clinic has not confirmed the test and medicine lists. Descriptions, brands, ranges and prices are drafts for review.
- Group headings and test or brand names exist in English only apart from the group headings.
- `ObservationDefinition` carries `critical` intervals for some values (for example haemoglobin), but the result screen judges only the reference range.
- Doctors' diagnosis, findings and the nurses' chart are not coded. If reports to ABDM or insurers are needed later, diagnoses (ICD-10) and vitals (LOINC) are the first to add.
