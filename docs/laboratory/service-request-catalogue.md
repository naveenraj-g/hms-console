# Service request catalogue (draft)

Draft list of what a doctor can order at Kumaran Gastro and Liver Care Center, for the pathology and radiology desks.

- **Listed**: named in the clinic's public directory profiles (Justdial and similar). Not an official menu.
- **Added**: typical for a gastro and liver clinic, not listed publicly. To confirm with the client.
- LOINC codes are not matched yet.

## Pathology

| Group | Test | Source |
|---|---|---|
| Biochemistry | Liver function test (panel) | Listed |
| | Bilirubin, total and direct | Listed |
| | Alkaline phosphatase | Listed |
| | AST (SGOT) and ALT (SGPT) | Part of the LFT panel, also orderable alone |
| | Total protein and albumin | Part of the LFT panel, also orderable alone |
| | Amylase | Listed |
| | Lipase | Added |
| | Kidney function test (urea, creatinine, electrolytes) | Added |
| | Blood glucose (fasting, post-meal), HbA1c | Added |
| | Lipid profile | Added |
| Haematology | Complete blood count | Added (definition in `complete-blood-count/`) |
| | ESR | Added |
| Coagulation | PT/INR | Added (important in liver disease) |
| | Bleeding time | Listed (bedside timed test, no tube) |
| Serology | Hepatitis B surface antigen | Added |
| | Hepatitis C antibody | Added |
| | H. pylori (stool antigen or serology) | Added |
| Tumour markers | Alpha-fetoprotein (AFP) | Listed |
| | CA 19-9 | Added |
| Urine and stool | Urine routine, stool routine and occult blood | Added |
| Histopathology | Biopsy (stomach, liver, colon) | Added (tissue sample, not a tube) |

## Imaging

| Study | Source |
|---|---|
| FibroScan (liver stiffness) | Listed (result is a number: kPa, usually plus a fat score) |
| Ultrasound abdomen | Added (in-house or referred out?) |
| X-ray chest, CT abdomen | Added (probably referred out) |

## Procedures (their own category, not lab or radiology)

- Upper GI endoscopy (OGD), esophageal dilatation, esophageal stent placement, endoscopic variceal banding, PEG tube placement, ERCP: all listed.
- Colonoscopy: added.

These must not appear on the Pathology or Radiology desks.

## For finishing the flow now

The first six pathology items (LFT, bilirubin, ALP, amylase, AFP, bleeding time), FibroScan and ultrasound abdomen are enough to test everything.

## Questions for the client

1. Which tests do you run in your own lab, and which do you send out?
2. Are single tests (bilirubin, ALP, SGOT, SGPT) orderable on their own, or only inside panels?
3. Which imaging is done in-house (FibroScan, ultrasound abdomen), and which is referred?
4. Do you take tissue samples (biopsy) and who reports them?
5. Per test: which sample or tube, which values are reported, and the reference ranges your analyser prints.

## Next steps

- Match each test to a LOINC code from the terminology loaded on the FHIR server (about 102,000 LOINC codes are loaded; SNOMED is not).
- Build two value sets for `ServiceRequest.code`: "Pathology tests" and "Imaging studies". HL7's default for that field (SNOMED procedure codes) is empty on this server.
- Write the ActivityDefinition, SpecimenDefinition and ObservationDefinitions per test, as in `liver-function-test/` and `complete-blood-count/`.
