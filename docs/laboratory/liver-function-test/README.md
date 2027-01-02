# Liver function test: example definitions (FHIR R4)

> **Early example, kept for reading only.** The real definitions that are loaded on the FHIR server are in
> `fhir-server/data/Kumaran/definitions/` (this test is `test-liver-function-test.json`, its 7 analytes are
> `obs-*.json`, its sample is `spec-serum.json`). They are loaded by `just kumaran-definitions-seed`, and their codes
> were checked against the loaded LOINC table. If this folder differs, those files win. See
> [`../lab-definitions.md`](../lab-definitions.md).

A worked example of how one lab test is described once, as data.

- `ActivityDefinition.json`: the orderable test. Links to the sample and the analytes.
- `SpecimenDefinition.json`: what to collect (5 mL venous blood, serum, tube, fasting, handling, rejection).
- `ObservationDefinition-*.json`: one per analyte (code, unit, method, normal range).

Links: ActivityDefinition `specimenRequirement` -> SpecimenDefinition; `observationResultRequirement` -> each ObservationDefinition.

Notes
- These are templates. No patient data. Real Specimen and Observation records are written only when the technician saves.
- The ranges, methods, volumes and stability times are typical textbook values. Replace them with the lab's own analyser and SOP values.
- The codes in THIS folder are from memory and were not checked. (The loaded files are.)
- This folder itself is not loaded anywhere. The FHIR server and the gateway do support the three resources now.
