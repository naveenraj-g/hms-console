# Notice pipeline: reading and updating Communications

For the team that builds the sender. This app writes a `Communication` for every message a patient should get (today:
"your visit is booked", by email). The pipeline reads the waiting ones, sends them, and records what happened.
It talks to the FHIR GraphQL gateway, the same way the agent does (`docs/agent-terminology`).

How the app writes the records, and how to add a new notice, is in `README.md` in this folder. This file is only the
reading side.

## 1. The flow

```
 app (booking)                     pipeline                              provider
 ─────────────                     ────────                              ────────
 save Communication
   status = preparation  ───────▶  poll: status=preparation
                                   (recipient Patient in the same answer)
                                   set status = in-progress
                                   choose the address from the Patient
                                   send ──────────────────────────────▶  email / WhatsApp
                                   set status = completed (+ sent)       ◀── ok
                                      or not-done (+ reason)             ◀── failed
```

- One Communication per channel, so the email and the WhatsApp message of one booking succeed or fail separately.
- The app creates a record only for a channel the patient can be reached on. A patient with no email has no email record.
- Later this becomes event-driven: the event carries the Communication id and the consumer reads the Communication and its
  Patient exactly as below (section 6). Nothing else changes.

## 2. The endpoint and the token

| | |
|---|---|
| Hosted | `POST https://hms-api.drgodly.com/gql/fhir` |
| Local | `POST http://localhost:8005/gql/fhir` |
| Body | `{ "query": "...", "variables": { ... } }` |
| Headers | `Content-Type: application/json`, `Authorization: Bearer <token>` |

- The gateway verifies the token and scopes everything to the organisation inside it (`activeOrganizationId`). The
  pipeline never sends an organisation id, and one token sees one organisation's records. A pipeline that serves two
  clinics needs one token each.
- Permissions the token needs: `communication:read`, `communication:update`, `patient:read`.
- **Who signs in.** Until client credentials exist, the pipeline signs in as a **service user** with the `backend-service`
  role (`bezs-iam/scripts/seed-backend-service-role.ts`: `communication` read and update, `patient` read, no menu). Other
  backends can use the same user for now. The user must have **no two-factor sign-in**.
- **How it gets the token: `iam_token.py`** (in this folder; `pip install httpx`). Set `IAM_URL`, `IAM_SERVICE_EMAIL` and
  `IAM_SERVICE_PASSWORD` in the environment, then:

  ```python
  from iam_token import get_iam_jwt, get_iam_jwt_async
  token = get_iam_jwt()                 # or: token = await get_iam_jwt_async()
  headers = {"Authorization": f"Bearer {token}"}
  ```

  What it does: (1) `POST {IAM}/api/auth/sign-in/email` once, and stores the **session token** with its expiry in a small
  file (`.iam-session.json`, mode 0600; about 7 days); (2) for every call, `GET {IAM}/api/auth/token` with that session as
  a bearer token, which returns the **JWT** for the gateway (about 15 minutes). If the stored session is missing,
  expired or refused, it signs in again by itself. IAM allows only 5 sign-ins a minute, which is why the session is kept.
  Check the setup with `python iam_token.py` (prints the user, organisation, permission count and expiry, never the token).
  Keep the password in the environment or a secret store, and keep the session file out of git.
- Later this is replaced by client credentials; `get_iam_jwt()` is the only place that changes.
- Never log the token, and never put it in a message or ticket.

## 3. Reading the waiting messages (poll)

```graphql
query WaitingNotices($medium: String, $count: Int!, $offset: Int!) {
  searchFhirCommunications(
    status: "preparation"
    medium: $medium
    count: $count
    offset: $offset
    sort: "_lastUpdated"
    total: NONE
    include: ["Communication:recipient"]
  ) {
    communications {
      id
      status
      identifier { system value }
      medium { text coding { system code } }
      topic { text }
      payload { contentString }
      subject { reference }
      recipient { reference }
      about { reference }
    }
    included
    nextOffset
  }
}
```

Variables: `{ "medium": null, "count": 50, "offset": 0 }`

- `status: "preparation"` is the waiting list. Add `medium` to read one channel at a time, for example email:
  `"http://terminology.hl7.org/CodeSystem/v3-ParticipationMode|EMAILWRIT"`.
- `sort: "_lastUpdated"` is oldest first (the default is newest first). `total: NONE` skips the count.
- `included` holds the recipient Patients as raw FHIR JSON, so the address comes in the **same request**. No second call
  per message. Match a Patient to its message by `resourceType == "Patient"` and `id` equal to the part after `Patient/`
  in `recipient[0].reference`.
- Page with `offset` until `nextOffset` is `null`. Page size 50 is fine.
- To limit to one patient: `patient: "Patient/<id>"`. Tested against the FHIR server in
  `fhir-server/tests/integration/communication/test_notice_pipeline.py`.
- Poll about every 30 seconds. The gateway allows 400 reads and **80 writes** per minute per user, and every update below is a
  write (section 5).

### What the answer looks like

The full answer to the query above (two waiting emails, for two patients; the HTML and text are shortened). This is the
exact shape: GraphQL returns only the fields the query asks for.

```json
{
  "data": {
    "searchFhirCommunications": {
      "communications": [
        {
          "id": "1042",
          "status": "preparation",
          "identifier": [{ "system": "urn:hms:notice", "value": "appointment-booked|Appointment/771|email" }],
          "medium": [{ "text": "Email", "coding": [{ "system": "http://terminology.hl7.org/CodeSystem/v3-ParticipationMode", "code": "EMAILWRIT" }] }],
          "topic": { "text": "Your visit to Kumaran Gastro and Liver Care Center is booked" },
          "payload": [
            { "contentString": "<!doctype html><html lang=\"en\">...</html>" },
            { "contentString": "Hello Suresh Kumar,\n\nYour visit is booked. Here are the details.\n..." }
          ],
          "subject": { "reference": "Patient/10007" },
          "recipient": [{ "reference": "Patient/10007" }],
          "about": [{ "reference": "Appointment/771" }]
        },
        {
          "id": "1043",
          "status": "preparation",
          "identifier": [{ "system": "urn:hms:notice", "value": "appointment-booked|Appointment/772|email" }],
          "medium": [{ "text": "Email", "coding": [{ "system": "http://terminology.hl7.org/CodeSystem/v3-ParticipationMode", "code": "EMAILWRIT" }] }],
          "topic": { "text": "Your visit to Kumaran Gastro and Liver Care Center is booked" },
          "payload": [
            { "contentString": "<!doctype html><html lang=\"en\">...</html>" },
            { "contentString": "Hello Meena Devi,\n\nYour visit is booked. Here are the details.\n..." }
          ],
          "subject": { "reference": "Patient/10012" },
          "recipient": [{ "reference": "Patient/10012" }],
          "about": [{ "reference": "Appointment/772" }]
        }
      ],
      "included": [
        {
          "resourceType": "Patient",
          "id": "10007",
          "active": true,
          "name": [{ "text": "Suresh Kumar" }],
          "gender": "male",
          "birthDate": "1981",
          "telecom": [
            { "system": "phone", "use": "mobile", "value": "+919876543210" },
            { "system": "email", "use": "home", "value": "suresh@example.com" }
          ]
        },
        {
          "resourceType": "Patient",
          "id": "10012",
          "active": true,
          "name": [{ "text": "Meena Devi" }],
          "gender": "female",
          "birthDate": "1975",
          "telecom": [
            { "system": "email", "value": "meena.devi@example.com", "rank": 1 },
            { "system": "email", "use": "old", "value": "meena.old@example.com" },
            { "system": "phone", "use": "mobile", "value": "+919812345678" }
          ]
        }
      ],
      "nextOffset": null
    }
  }
}
```

Reading it:

- `communications` is this page of waiting messages. An empty list (`"communications": []`) means nothing is waiting.
- `included` has the recipient Patients as raw FHIR JSON. A patient with several messages waiting (an email and a WhatsApp
  message for one booking) should appear once; look them up by `id` rather than by position. Each Patient has every element
  of the record (shortened above), so read only `id`, `name` and `telecom`. If a message's Patient is not in `included`,
  treat it as having no address: set `not-done` with a reason, do not retry in a loop.
- `nextOffset` is `null` on the last page. When a page is full there is a number, and that number is the `offset` for the
  next request:

```json
{ "data": { "searchFhirCommunications": { "communications": [ "...50 messages..." ], "included": [ "...their patients..." ], "nextOffset": 50 } } }
```

- Here `10012` shows the address rules from section 4: the email with `rank: 1` is used, the `old` one is skipped.

| Element | Use |
|---|---|
| `medium` | the channel. `EMAILWRIT` is email. WhatsApp has no standard code: see section 7. |
| `topic.text` | the email's **subject line**. |
| `payload[0].contentString` | the finished **HTML** message (email). |
| `payload[1].contentString` | the same message as **plain text**. Send both as a multipart email. |
| `recipient[0].reference` | the Patient to write to. |
| `about[0].reference` | what it is about (the Appointment). Not needed to send. |
| `identifier[0].value` | `<template>\|<Type>/<id>\|<channel>`. Unique per notice: use it as the idempotency key with the provider. |

The message text is already written in the patient's language and already contains their name. Send it as it is.

## 4. Where the address comes from

The address is **not** on the Communication. It is on the Patient in `included`:

```json
{
  "resourceType": "Patient",
  "id": "10007",
  "name": [{ "text": "Suresh Kumar" }],
  "telecom": [
    { "system": "phone", "use": "mobile", "value": "+919876543210" },
    { "system": "email", "use": "home", "value": "suresh@example.com" }
  ]
}
```

| Channel | Take | Rules |
|---|---|---|
| Email | the `telecom` entry with `system == "email"` | skip `use == "old"`; if several, the lowest `rank`, else the first; trim spaces; skip an empty value |
| WhatsApp | the `telecom` entry with `system == "phone"` | prefer `use == "mobile"`, skip `use == "old"`; remove spaces, dashes and brackets; it must start with `+` and the country code (registration stores `+91...` this way) |

- Reading it at send time (not copying it onto the Communication) means a corrected number is used, and no health data is
  copied into a second place.
- **No usable address** (the patient lost their email since booking, or a number that is not in international form):
  do not send. Set the message to `not-done` with the reason (section 5). Never guess a country code.
- **Open point:** for an older patient number with no `+` (10 digits), decide whether to assume `+91` or refuse.
  Refusing is the safe default.

## 5. Updating the status

Use the update mutation. It is a merge-patch: only the elements you send change.

```graphql
mutation UpdateNotice($id: String!, $input: FhirCommunicationPatchInput!) {
  updateFhirCommunication(id: $id, input: $input) { id status }
}
```

| When | `input` |
|---|---|
| Picked up (before sending) | `{ "status": "in-progress" }` |
| Sent | `{ "status": "completed", "sent": "2026-12-24T07:05:12Z" }` (an ISO instant, UTC) |
| Could not send | `{ "status": "not-done", "statusReason": { "text": "No email address on the patient record" } }` |

The answer is the new status:

```json
{ "data": { "updateFhirCommunication": { "id": "1042", "status": "completed" } } }
```

- Status values are exactly `preparation`, `in-progress`, `completed`, `not-done`. (`entered-in-error` if a message was
  created by mistake.)
- Write **a short, plain reason** in `statusReason.text`: it is shown to staff. Never put the message text, the address or
  the provider's raw error body in it. Put the provider's technical error in your own logs, with the Communication id.
- Setting `in-progress` first keeps two runs from sending the same message. Run **one pipeline instance per
  organisation** for now: the FHIR update has no "only if still waiting" check, so two instances could both pick one up.
  Treat `in-progress` older than, say, 15 minutes as stuck and set it back to `preparation` (or to `not-done`).
- Retry policy is yours. A failure that may pass (provider down, 5xx) can go back to `preparation` after a delay; keep
  a count of attempts in your own store, and give up with `not-done` after a few. The app never retries on its own.
- **Write limit.** Every update is a write, and the gateway allows 80 writes per minute per user, shared with the console
  if the same user is used. Two updates per message (`in-progress`, then `completed`) is about 40 messages a minute.
  Batch your polling and do not loop faster than that. If you need more, ask for a higher limit for the pipeline's
  user instead of skipping the status updates.

## 6. Reading one message by id (for the event-driven version)

```graphql
query OneNotice($id: String!) {
  getFhirCommunication(id: $id) {
    id status medium { text coding { system code } } topic { text }
    payload { contentString } recipient { reference }
  }
}
```

```graphql
query RecipientContact($id: String!) {
  getFhirPatient(id: $id) { id name { text given family } telecom { system value use rank } }
}
```

The consumer gets the id from the event, runs the first query, takes the Patient id from `recipient[0].reference`, runs
the second, and then follows sections 4 and 5. The polling query in section 3 is the same two reads in one request.

## 7. WhatsApp

The app creates a WhatsApp Communication for a booking when the patient has a mobile number (at least ten digits), next to
the email one when there is an email. Same outbox idea, tracked on its own:

- **`medium`:** `[{ "text": "WhatsApp" }]`, no coding (WhatsApp has no standard code, and a made-up code system makes the FHIR
  server time out on save). Read the text.
- **`payload[0].contentString`:** the finished message as plain text, already in the patient's language with their name:
  greeting, the details (doctor, service, place, date, time), how to reach the clinic, and the closing. No HTML.
- **`identifier[0].value`:** `appointment-booked|Appointment/<id>|whatsapp`. Use it as the idempotency key.
- **Number:** read it from the Patient's `telecom` at send time (section 4).
- **Still to agree with the provider (Meta Cloud API, Twilio, other):** WhatsApp lets a business start a conversation only
  with a message template approved in advance. The record carries the finished text, not template values, so the sender
  either sends this text where the provider allows free text, or maps it to an approved template. If a template with
  named values is needed, tell the app team: the values (doctor, date, time ...) can be added to the payload as JSON.

## 8. Errors

Errors come in two layers: HTTP errors from before GraphQL runs (401 token problems, 429 rate limit, body
`{"detail": "..."}`), and GraphQL errors (HTTP 200 with an `errors` array and `extensions.code` as a number). The table of
codes, the exact bodies and a Python helper that reads both are in `docs/agent-terminology/README.md`, section 6. Use the
same helper here.

What it means for the pipeline:

| Error | Do |
|---|---|
| 401 | the token expired: fetch a new one and retry once |
| 429 | wait `Retry-After` seconds, then continue |
| 5xx or timeout | leave the message as it is and try again on the next poll |
| 404 on update | the record was deleted: skip it |
| 403 | the token lacks a permission (section 2): stop and alert, do not loop |

## 9. A sketch of the loop (Python)

```python
import asyncio
import httpx

GATEWAY = "https://hms-api.drgodly.com/gql/fhir"   # from configuration
EMAIL = "http://terminology.hl7.org/CodeSystem/v3-ParticipationMode|EMAILWRIT"

WAITING = """
query WaitingNotices($medium: String, $count: Int!, $offset: Int!) {
  searchFhirCommunications(status: "preparation", medium: $medium, count: $count, offset: $offset,
                           sort: "_lastUpdated", total: NONE, include: ["Communication:recipient"]) {
    communications { id identifier { value } topic { text } payload { contentString } recipient { reference } }
    included
    nextOffset
  }
}
"""
UPDATE = """
mutation UpdateNotice($id: String!, $input: FhirCommunicationPatchInput!) {
  updateFhirCommunication(id: $id, input: $input) { id status }
}
"""

def email_of(patient: dict) -> str | None:
    points = [t for t in patient.get("telecom", []) if t.get("system") == "email" and t.get("use") != "old" and (t.get("value") or "").strip()]
    points.sort(key=lambda t: t.get("rank", 999))
    return points[0]["value"].strip() if points else None

async def run_once(http: httpx.AsyncClient, token: str, send_email) -> None:
    headers = {"Authorization": f"Bearer {token}"}          # token: section 2; gql() and its errors: section 8
    offset = 0
    while offset is not None:
        data = await gql(http, GATEWAY, headers, WAITING, {"medium": EMAIL, "count": 50, "offset": offset})
        page = data["searchFhirCommunications"]
        patients = {p["id"]: p for p in page["included"] if p.get("resourceType") == "Patient"}
        for message in page["communications"]:
            patient_id = message["recipient"][0]["reference"].split("/")[1]
            await gql(http, GATEWAY, headers, UPDATE, {"id": message["id"], "input": {"status": "in-progress"}})
            address = email_of(patients.get(patient_id, {}))
            if not address:
                patch = {"status": "not-done", "statusReason": {"text": "No email address on the patient record"}}
            else:
                try:
                    html, text = (p["contentString"] for p in message["payload"][:2])
                    await send_email(to=address, subject=message["topic"]["text"], html=html, text=text,
                                     key=message["identifier"][0]["value"])
                    patch = {"status": "completed", "sent": now_utc_iso()}
                except Exception:
                    patch = {"status": "not-done", "statusReason": {"text": "The email could not be sent"}}
            await gql(http, GATEWAY, headers, UPDATE, {"id": message["id"], "input": patch})
        offset = page["nextOffset"]
```

(`gql`, `now_utc_iso` and `send_email` are yours; `gql` is the helper from the agent document. Log the Communication id
and the outcome, never the address, the message or the token.)

## 10. Privacy

- The payload holds the patient's name and visit details. Do not log it.
- Log only: Communication id, channel, outcome, timing.
- The address belongs to the Patient record. Do not store a copy in the pipeline's own database beyond the send.

## 11. Open points

- The pipeline's identity and how it gets a token (section 2).
- Assumed country code for a number without `+` (section 4).
- The WhatsApp provider and whether an approved template is needed (section 7).
- A higher write limit for the pipeline's user if the volume grows (section 5).
