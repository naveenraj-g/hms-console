# Lab definitions and prices: what they are and how the lab and billing use them

A "definition" is a template that describes a test ONCE, as data, so the laboratory screens and the billing desk do not hard-code tests. No patient data is in them. The real Specimen, Observations and DiagnosticReport are written only when the technician saves.

The list of tests (the code lists the doctor picks from) is described in [`../terminology/how-the-clinic-lists-work.md`](../terminology/how-the-clinic-lists-work.md). This file is about what sits behind each test.

## 1. The five resources and how they link

```
 ActivityDefinition  (one per orderable test or scan; identifier http://loinc.org|<code>)
   |-- specimenRequirement --------> SpecimenDefinition   (what to collect: tube, volume, handling, rejection)
   |-- observationResultRequirement -> ObservationDefinition x N  (one per result value: unit, method, ranges)
   '-- instance (pointed at BY) <---- ChargeItemDefinition (the price, FHIR R5)
 Medication (one per medicine) <---- ChargeItemDefinition (price per unit; identifier <system>|<code>)
```

| Resource | Count | What it holds |
|---|---|---|
| `ActivityDefinition` | 50 | the test: LOINC code and the clinic's name, `usage` (patient preparation text, for example "Fasting for 8 to 12 hours is preferred"), `topic` (for example Biochemistry), `kind` ServiceRequest, India jurisdiction, and links to the sample and the result values |
| `SpecimenDefinition` | 7 | serum, EDTA blood, citrate plasma, fluoride plasma, urine, stool, tissue in formalin: the kind of sample, tube and cap, volume and minimum, how it is taken, patient preparation, handling and the reasons to reject it |
| `ObservationDefinition` | 71 | one result value: LOINC code, permitted data type, method, report name, unit (UCUM), decimals and the reference ranges by sex and age |
| `ChargeItemDefinition` | 137 (50 tests + 87 medicines) | the base price in INR. The ONE resource served as FHIR R5, because R5 lets `instance` point at an ActivityDefinition (R4 does not) |
| `Medication` | 87 | the medicine catalogue (see the terminology document) |

Files are in `fhir-server/data/Kumaran/definitions/` (`activity-definitions`, `specimen-definitions`, `observation-definitions`, `charge-item-definitions`, `medications`). Many tests share the same sample or the same result value (`spec-serum` is used by every serum test), which is why there are only 7 samples for 50 tests.

## 2. Loading

`scripts/kumaran_definitions/seed.py` (`just kumaran-definitions-seed`, on the VPS `just vps-seed-kumaran`):

1. Writes in the order each one points at the one before: ObservationDefinition, SpecimenDefinition, ActivityDefinition, Medication, ChargeItemDefinition.
2. The files refer to each other by their OWN ids ("SpecimenDefinition/spec-serum"). The server hands out its own numbers, so the script swaps every such reference for the server's id as it writes.
3. Idempotent: every file carries an identifier (`.../identifier/lab-definition`, `.../identifier/charge-definition`, `.../identifier/medication-catalogue`). A record that exists is left alone, or brought up to date with `--update`.
4. It goes through the server's own API code, as the clinic's organisation, so records get the same validation and ownership as one saved over HTTP.
5. Before writing it checks that every ActivityDefinition has exactly one price and every price points at something that exists, so a test and its price cannot drift apart.

Flags: `--dry-run` (check the files only), `--update`, `--org <id>`, `--dir <folder>`. The IAM role that runs it needs create, read and update on the five resources.

## 3. How the console uses them

### 3.1 The lab's sample and result steps

`LabWorkGraphqlService.read` (`laboratory/server/infrastructure/work/`):

1. The order carries the test's LOINC code (`ServiceRequest.code`).
2. It finds the ActivityDefinition with `identifier=http://loinc.org|<code>` (R4 has no `code` search on this resource).
3. In ONE more aliased request it reads the SpecimenDefinition and every ObservationDefinition that test points at (ObservationDefinition has no search parameters in the gateway, so each is read by id). Code: `definitions.reader.ts`.
4. **Sample step** shows the SpecimenDefinition (tube, volume, preparation, handling, reasons to reject) and pre-fills the sample type.
5. **Result step** builds one row per ObservationDefinition: name, unit, decimals, method and the reference range for the patient's sex (`entities/lab-template.ts`: `rangeOf`, `rangeText`, `flagOf`). A value is a number, a Negative or Positive choice, or text, by the definition's permitted data type. The built-in demo list in `entities/tests.ts` is the fallback when the order has no definition, or the read fails (the failure is logged, because a missing `activity_definition|specimen_definition|observation_definition:read` would otherwise go unnoticed).
6. What is saved: Specimen (`urn:hms:lab-specimen|<order>`), one Observation per value (`urn:hms:lab-result|<order>:<analyte>`, carrying the LOINC code of the value, flag H, L or A as text only), and one DiagnosticReport (`urn:hms:lab-report|<order>`).

Radiology uses the same chain: the value rows are the ObservationDefinitions when the scan has some (FibroScan has liver stiffness and CAP); scans with none get the free-text sections Technique and Findings.

### 3.2 Billing

`billing/server/infrastructure/billing/prices.reader.ts`:

- **A test**: ActivityDefinition by `http://loinc.org|<code>`, then the ChargeItemDefinition whose `instance` is that ActivityDefinition; the first `base` price component in INR is the price. Two aliased requests for any number of tests.
- **A medicine**: the price file carries `<system>|<code>` as an identifier (the same RxNorm or SNOMED code the doctor's prescription carries), found with one search per code. The price is for ONE unit; the unit word comes from the price line's name ("Price per tablet").
- An order with no code, no definition, or no usable base price shows "No price set" and cannot be charged.
- The ChargeItem copies the price at the time of charging (`priceOverride` holds a changed price and its reason), and the Invoice copies the line amounts, so later rate changes never change a past invoice.

### 3.3 Administration screens

The same resources are managed in Administration, group "Definitions": Tests and scans (ActivityDefinition), Sample types (SpecimenDefinition), Result fields (ObservationDefinition), Charge item definitions (prices), Plan definitions, Device definitions; and group "Pharmacy": Medications. A test's sample types and result fields are CHOSEN from lists, never typed as references. Deleting a test is refused while a price points at it, a sample type or result field while a test uses it, and an active price cannot be deleted until it is retired. The full rules are in the root `CLAUDE.md`.

## 4. The test and scan list

50 tests and scans, all LOINC: 40 pathology (liver, pancreas, kidney, sugar and lipids, blood counts, clotting, infections, tumour markers, urine and stool, biopsy) and 10 imaging (FibroScan, ultrasound, X-ray, CT). The full table with LOINC codes is in `fhir-server/data/Kumaran/README.md`, and the clinic's questions are in [`service-request-catalogue.md`](./service-request-catalogue.md). Procedures (endoscopy, ERCP, banding, PEG) are not on any list: they go to neither desk.

Some notes that matter when reading results:

- Panels (liver, kidney, lipid, CBC, bilirubin, urinalysis, occult blood) are ordered as ONE test and give several values.
- Histopathology uses LOINC report codes as the thing to order (LOINC has no separate order code for a biopsy); its tissue sample is a formalin container, not a blood tube.
- FibroScan has two codes: liver stiffness (kPa) and ultrasound attenuation (CAP, the fat score).
- Fasting, 2 hours after a meal and random glucose are separate tests, as LOINC makes them.

## 5. Indian context and status

- India jurisdiction on every test and price; prices in INR.
- **Every range, method, volume, stability time and price is a typical value and a DRAFT.** The clinic replaces them with its own analyser and SOP values and its own rates (edit the file and run the seed with `--update`, or use Administration).
- The descriptions and the everyday names are ours, not LOINC's. A doctor of the clinic should review them.
- `ObservationDefinition` also carries `critical` intervals for some values (haemoglobin, platelets, WBC). The result screen judges only the reference range today.
- The clinic has not confirmed the list. The questions are in the catalogue file.

## 6. The two example folders

`liver-function-test/` and `complete-blood-count/` in this folder were the first worked examples (written before the server supported these resources). They are kept as a readable illustration of the shape, but the real, loaded definitions are the files in `fhir-server/data/Kumaran/definitions/`, and those win if they differ.
