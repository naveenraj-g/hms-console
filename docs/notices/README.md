# Patient notices (email and WhatsApp)

For the sending side (the pipeline team): see `pipeline.md` in this folder.

How this app tells a patient something (first case: "your visit is booked"), and what the sending pipeline reads.

## Flow

1. A feature finishes its work (for example `bookWalkInController` saves the Appointment).
2. It asks its notice use case (`NotifyAppointmentBooked`) to tell the patient. The use case reads the Patient's name and
   contact points, fills the template and saves ONE `Communication` per channel the patient can be reached on: an email
   when the record has an email address, a WhatsApp message when it has a mobile number, both when it has both, neither
   when it has neither (no placeholder for a missing channel). Each is saved on its own, so one failing does not stop the
   other. It never fails the booking: a notice that cannot be saved is logged (ids only).
3. The Communication is saved with `status: preparation`. That record is the outbox.
4. The sending pipeline reads the Communications in `preparation`, sends them, and sets the status.

## What the pipeline reads (email)

| Element | Value |
|---|---|
| `status` | `preparation` on creation. Pipeline sets `in-progress`, then `completed` (and `sent`) or `not-done` with `statusReason`. |
| `medium` | coding `http://terminology.hl7.org/CodeSystem/v3-ParticipationMode` `EMAILWRIT` (text "Email"). The standard code on purpose: a made-up code system makes the FHIR server ask an outside terminology service and the save times out. WhatsApp has no standard code: see the next section. |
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

## What the pipeline reads (WhatsApp)

The same record, with three differences: no HTML, no subject, and a `medium` without a coding.

| Element | Value |
|---|---|
| `status` | `preparation` on creation, same life cycle as the email. |
| `medium` | `[{ "text": "WhatsApp" }]` with NO coding (WhatsApp has no standard code, and a made-up code system makes the FHIR server time out). Match on the text. |
| `subject`, `recipient`, `about` | as for the email. The number is NOT on the record: read the patient's `telecom` (`system=phone`, a mobile first, skip `old`; keep digits and a leading `+`). |
| `payload[0].contentString` | the finished message as **plain text** (line breaks, no HTML), in the patient's language, with their name in it. Send it as it is. |
| `identifier` | `urn:hms:notice` \| `appointment-booked\|Appointment/<id>\|whatsapp`. |

Built by `whatsappNotice` in `src/modules/shared/server/notices/communication.ts`; the app only creates it when the patient
has a number of at least ten digits. Note for the provider: WhatsApp only lets a business start a conversation with a
template approved in advance, so the sender may have to map this text to an approved template (see `pipeline.md`, section 7).

## Templates (where they live)

- Engine: `src/modules/shared/server/notices` (`html` with escaping, the email frame, `defineEmailTemplate` and
  `defineTextTemplate`, `createNoticeRegistry`, `emailNotice` and `whatsappNotice` which build the Communications).
- A module owns its templates and its registry: `src/modules/scheduling/server/notices` (`appointment-booked.email.ts`,
  `appointment-booked.whatsapp.ts` and `index.ts`). The registry is typed: asking for an id that does not exist, or giving the wrong values, is a
  compile error.
- Wording is in the messages (en, hi, ta): `scheduling.notices.appointmentBooked.*` (the email and the WhatsApp text share it) and the shared frame
  `notices.layout.*` (clinic name, address, phone, footer). Change wording there, not in code.
- Every value put into HTML is escaped. Dates are shown in the clinic's time zone through the shared date helper.
- The language is English until a patient language is stored (`DEFAULT_NOTICE_LOCALE`).

## Adding a notice

1. Messages for the new template in all three languages, and `pnpm i18n:check`.
2. `<name>.email.ts` with `defineEmailTemplate("<name>", ...)` and, for WhatsApp, `<name>.whatsapp.ts` with `defineTextTemplate("<name>-whatsapp", ...)` in the module's `notices` folder; add them to the registry.
3. A use case like `notifyAppointmentBookedUseCase` and its DI binding.
4. The role that triggers it needs `communication:create` (the IAM seed for that app).
