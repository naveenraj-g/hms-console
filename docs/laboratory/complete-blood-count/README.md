# Complete blood count (CBC): example definitions (FHIR R4)

Same layout as `../liver-function-test`.

- `ActivityDefinition.json`: the orderable test (LOINC 57021-8, CBC with differential).
- `SpecimenDefinition.json`: 3 mL venous blood in an EDTA tube (purple cap), mixed at once, no fasting.
- `ObservationDefinition-*.json`: 14 analytes: haemoglobin, RBC, haematocrit, MCV, MCH, MCHC, RDW, total WBC, five differential percentages, platelets.

Differences from the liver function test
- The sample is whole blood in an EDTA tube, so it can NOT share a tube with serum tests (LFT, hepatitis). Same needle stick, different tube.
- Haemoglobin, RBC and haematocrit have separate male and female ranges (`gender` on the interval).
- Haemoglobin, WBC and platelets also have a `critical` interval (call the doctor at once).
- The differential is given as percentages. Absolute counts could be added as more definitions.

Notes
- Ranges, methods, volumes and stability times are typical values. Replace them with the lab's own analyser and SOP values.
- Codes (LOINC, SNOMED, v2-0487) are from memory and not yet checked against the terminology loaded on our FHIR server.
- Not loaded on any server yet.
