# Liver function test: example definitions (FHIR R4)

A worked example of how one lab test is described once, as data.

- `ActivityDefinition.json`: the orderable test. Links to the sample and the analytes.
- `SpecimenDefinition.json`: what to collect (5 mL venous blood, serum, tube, fasting, handling, rejection).
- `ObservationDefinition-*.json`: one per analyte (code, unit, method, normal range).

Links: ActivityDefinition `specimenRequirement` -> SpecimenDefinition; `observationResultRequirement` -> each ObservationDefinition.

Notes
- These are templates. No patient data. Real Specimen and Observation records are written only when the technician saves.
- The ranges, methods, volumes and stability times are typical textbook values. Replace them with the lab's own analyser and SOP values.
- Codes (LOINC, SNOMED, v2-0487) are from memory and not yet checked against the terminology loaded on our FHIR server.
- Not loaded on any server yet. The FHIR server and gateway support for these three resources is still to be confirmed.
