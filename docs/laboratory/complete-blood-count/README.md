# Complete blood count (CBC): example definitions (FHIR R4)

> **Early example, kept for reading only.** The loaded definition is `fhir-server/data/Kumaran/definitions/`
> (`test-complete-blood-count.json`, `obs-hemoglobin.json` and the other `obs-*.json`, sample `spec-edta-blood.json`),
> loaded by `just kumaran-definitions-seed`. Those files win if this folder differs. See [`../lab-definitions.md`](../lab-definitions.md).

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
- The codes in THIS folder are from memory and were not checked. (The loaded files are.)
- This folder itself is not loaded anywhere.
