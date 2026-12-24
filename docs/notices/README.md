# Patient notices (email now, WhatsApp next)

For the sending side (the pipeline team): see `pipeline.md` in this folder.

How this app tells a patient something (first case: "your visit is booked"), and what the sending pipeline reads.

## Flow

1. A feature finishes its work (for example `bookWalkInController` saves the Appointment).
2. It asks its notice use case (`NotifyAppointmentBooked`) to tell the patient. The use case reads the Patient's name and
   contact points, fills the template and saves ONE `Communication` per channel the patient can be reached on.
   No email on the record means no email notice (no placeholder). It never fails the booking: a notice that cannot be
   saved is logged (ids only).
3. The Communication is saved with `status: preparation`. That record is the outbox.
4. The sending pipeline reads the Communications in `preparation`, sends them, and sets the status.

## What the pipeline reads (email)

| Element | Value |
|---|---|
| `status` | `preparation` on creation. Pipeline sets `in-progress`, then `completed` (and `sent`) or `not-done` with `statusReason`. |
| `medium` | coding `http://terminology.hl7.org/CodeSystem/v3-ParticipationMode` `EMAILWRIT` (text "Email"). The standard code on purpose: a made-up code system makes the FHIR server ask an outside terminology service and the save times out. WhatsApp has no standard code: to be agreed. |
| `subject`, `recipient` | `Patient/<id>`. The address is NOT on the record: read the patient's `telecom` (`system=email`) when sending. |
| `about` | the record it is about, `Appointment/<id>`. |
| `topic.text` | the email's subject line. |
| `payload[0].contentString` | the finished HTML message. |
| `payload[1].contentString` | the same message as plain text. |
| `identifier` | `urn:hms:notice` \| `<template id>\|<Type>/<id>\|email`, for example `appointment-booked\|Appointment/123\|email`. |

Query for the waiting list, with each recipient in the same answer:
`searchFhirCommunications(status: "preparation", include: ["Communication:recipient"])`, narrowed with `patient:
"Patient/<id>"` or `medium`. Tested in `fhir-server/tests/integration/communication/test_notice_pipeline.py`.

The sender needs `communication` read and update, and `patient` read.

## Templates (where they live)

- Engine: `src/modules/shared/server/notices` (`html` with escaping, the email frame, `defineEmailTemplate`,
  `createNoticeRegistry`, `emailNotice` which builds the Communication).
- A module owns its templates and its registry: `src/modules/scheduling/server/notices` (`appointment-booked.email.ts`
  and `index.ts`). The registry is typed: asking for an id that does not exist, or giving the wrong values, is a
  compile error.
- Wording is in the messages (en, hi, ta): `scheduling.notices.appointmentBooked.*` and the shared frame
  `notices.layout.*` (clinic name, address, phone, footer). Change wording there, not in code.
- Every value put into HTML is escaped. Dates are shown in the clinic's time zone through the shared date helper.
- The language is English until a patient language is stored (`DEFAULT_NOTICE_LOCALE`).

## Adding a notice

1. Messages for the new template in all three languages, and `pnpm i18n:check`.
2. `<name>.email.ts` with `defineEmailTemplate("<name>", ...)` in the module's `notices` folder; add it to the registry.
3. A use case like `notifyAppointmentBookedUseCase` and its DI binding.
4. The role that triggers it needs `communication:create` (the IAM seed for that app).
