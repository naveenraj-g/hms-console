# Terminology retrieval for the consultation agent

For the agent team. It describes how the consultation agent should read the clinic's code lists (value sets) through a
**retrieval tool**, instead of having the codes written into the prompt or the code.

## 1. The idea in one minute

- The clinic decides which tests, scans and medicines a doctor may order. Each list is a FHIR **value set** with a canonical
  URL, for example `https://hms.drgodly.com/fhir/ValueSet/kumaran-lab-tests` (the clinic's 206 lab tests, each with a LOINC
  code, a name and the clinic's own wording as a synonym). The lists changed in January 2027: the URLs in section 2 marked
  **new** are the ones to use; the ones marked **old** still exist on the server but are being retired.
- The **front end sends the value set URLs** with the consultation request. The agent never has them written in
  its code, so a new list or a second clinic needs no agent change.
- The agent has a **retrieval tool** that reads a value set from the FHIR GraphQL gateway. It calls the gateway **with the
  same bearer token the agent endpoint received**.
- The agent may only suggest codes that came out of the tool. Before anything is saved, the HMS server checks every
  suggested code against the value set again (section 8). The model's answer is a suggestion, never a fact.

```
 doctor's browser ─▶ console ─▶ HMS server ─▶ agent endpoint   (token T, conversation, valueSets[])
                                                   │
                                                   │ retrieval tool  (same token T)
                                                   ▼
                                     FHIR GraphQL gateway ─▶ FHIR server (terminology)
```

## 2. What the agent endpoint receives

Today the HMS server posts `{"conversation": ["Doctor: ...", "Patient: ..."]}` to `/api/agent/consultation-workflow` with the
doctor's token. **Proposed addition** (to agree with the HMS server team, field names are not final):

```json
{
  "conversation": ["Doctor: What brings you in?", "Patient: ..."],
  "valueSets": [
    {
      "url": "https://hms.drgodly.com/fhir/ValueSet/kumaran-lab-tests",
      "use": "ServiceRequest.code",
      "description": "Lab tests the clinic can order"
    },
    {
      "url": "https://hms.drgodly.com/fhir/ValueSet/kumaran-medicines",
      "use": "MedicationRequest.medication",
      "description": "Medicines the clinic stocks and prices"
    }
  ]
}
```

- `url` is the canonical URL. It is the same on every server. **Never send or use numeric ids**: a value set has a different
  id in every database.
- `use` and `description` tell the model what the list is for. The agent builds the tool description from them.
- The agent must treat `valueSets` as the **allowlist**: the tool refuses any URL that was not in the request (section 5).
- The URLs known today. All start with `https://hms.drgodly.com/fhir/ValueSet/` (shown here as `.../`).

**Lab tests (new)**: for `ServiceRequest.code`. Every code is a LOINC code (system `http://loinc.org`); the display is LOINC's
own name and the clinic's own name is a synonym (for example "Liver Function Test (LFT)"). Start with the master set; if
that is too big for a test, use the one section that fits.

| Value set | Canonical URL | Concepts |
|---|---|---|
| **Master: every lab test** | `.../kumaran-lab-tests` | 206 |
| Profiles (CBC, LFT, lipid, renal ...) | `.../kumaran-lab-profiles` | 8 |
| Biochemistry | `.../kumaran-lab-biochemistry` | 108 |
| Haematology | `.../kumaran-lab-haematology` | 18 |
| Serology | `.../kumaran-lab-serology` | 8 |
| Immunology | `.../kumaran-lab-immunology` | 4 |
| Endocrinology (hormones) | `.../kumaran-lab-endocrinology` | 15 |
| Urine examination | `.../kumaran-lab-urine-examination` | 19 |
| Stool examination | `.../kumaran-lab-stool-examination` | 8 |
| Microbiology | `.../kumaran-lab-microbiology` | 5 |
| Clinical pathology | `.../kumaran-lab-clinical-pathology` | 5 |
| Microscopy | `.../kumaran-lab-microscopy` | 1 |
| Molecular biology | `.../kumaran-lab-molecular-biology` | 1 |
| Semen analysis | `.../kumaran-lab-semen-analysis` | 1 |
| Rapid card tests | `.../kumaran-lab-rapid-cards` | 4 |
| Others | `.../kumaran-lab-others` | 1 |

Every test is in exactly one section, so the sections add up to the master set.

**Medicines (new)**: for `MedicationRequest.medication`. These are the clinic's own stock list: a **brand** name with the
clinic's product number as the code, in the clinic's own code system
`https://hms.drgodly.com/fhir/CodeSystem/kumaran-medicines` (for example code `0056`, display "Folvite"). There is no
RxNorm or SNOMED CT code for a brand. Only medicines that have a price are listed (147 today; another 62 follow when the
clinic gives their prices). Supplies such as gloves, stents and syringes are not medicines and are not here.

| Value set | Canonical URL | Concepts |
|---|---|---|
| **Master: every medicine** | `.../kumaran-medicines` | 147 |
| Tablets | `.../kumaran-medicines-tablets` | 84 |
| Capsules | `.../kumaran-medicines-capsules` | 7 |
| Injections | `.../kumaran-medicines-injections` | 25 |
| Syrups and liquids | `.../kumaran-medicines-liquids` | 13 |
| IV fluids | `.../kumaran-medicines-iv-fluids` | 8 |
| Other forms (sachets, ointments, suppositories ...) | `.../kumaran-medicines-others` | 10 |

A medicine's `synonyms` hold its generic name from the clinic's stock list (for example "rabeprazole sodium 20 mg"), so a
search by the generic name finds the brands. That generic name was typed by hand at the clinic and is **not checked**: some
are wrong. Use it to find a brand, never as the truth about the ingredient.

**Scans (still the old list)**: no new list exists yet, because the clinic has not given one.

| Value set | Canonical URL | Concepts |
|---|---|---|
| Imaging studies (LOINC) | `.../kumaran-imaging-studies` | 10 |

**Old value sets (retired, do not use for new work)**: kept on the server for now. Their definitions and prices have been
deleted or replaced, so a code from them may no longer have a test definition or a price behind it.

| Value set | Canonical URL | Concepts | Replaced by |
|---|---|---|---|
| Old: all orderable services | `.../kumaran-orderable-services` | 50 | `kumaran-lab-tests` (lab) and `kumaran-imaging-studies` (scans) |
| Old: pathology tests | `.../kumaran-pathology-tests` | 40 | `kumaran-lab-tests` |
| Old: medicines (generic, RxNorm and SNOMED CT) | `.../kumaran-medications` | 87 | `kumaran-medicines` |

## 3. The endpoint

| | |
|---|---|
| Hosted | `POST https://hms-api.drgodly.com/gql/fhir` |
| Local | `POST http://localhost:8005/gql/fhir` |
| Body | JSON: `{ "query": "...", "variables": { ... } }` |
| Headers | `Content-Type: application/json`, `Authorization: Bearer <token>`, optional `X-Request-ID` |

- **Token.** Use the exact bearer token the agent endpoint received (the doctor's IAM token). Do not mint, refresh or cache
  it beyond the request. The gateway verifies it and scopes every answer to the token's organisation, so the agent never
  sends an organisation id. Never log the token. (Later this becomes a client-credentials / token-exchange flow; the
  tool code should take the token from one function so that change touches one place.)
- **`X-Request-ID`.** If the agent endpoint received one, forward it. The same id then shows in the console's, the
  gateway's and the FHIR server's logs.
- Terminology is read-only. There are no mutations here.

## 4. The two queries

Keep the query text **fixed in code** and send only `variables`. Never build a query string from the model's output.

### 4.1 Read a value set (search inside it)

```graphql
query ExpandValueSet($url: String!, $q: String, $limit: Int!, $offset: Int!) {
  expandTerminologyValueSetByUrl(url: $url, q: $q, limit: $limit, offset: $offset) {
    url
    title
    total
    offset
    concepts {
      code
      display
      system
      definition
      synonyms
    }
  }
}
```

Variables: `{ "url": "<canonical url>", "q": "liver", "limit": 10, "offset": 0 }`

- `q` is an optional text filter inside the set. Leave it out (`null`) to read the whole list.
- `total` is the number of matches, so `offset + concepts.length < total` means there is more.
- Each concept: `code` + `system` identify it (always keep the pair), `display` is the official name,
  `definition` is one sentence on what it is, `synonyms` are other names of the concept (for a lab test the clinic's own wording, for example "Liver Function Test (LFT)"; for a medicine its generic name from the clinic's stock list, for example "mesalamine 1200 mg"), in the order they were stored. A SNOMED CT concept also carries SNOMED's own synonyms, so do not treat the first one as the clinic's name; use all of them as names to match.
  `definition` may be `null` and `synonyms` may be `[]`.
- A concept with `definition: null` and `synonyms: []` is still valid. Rarely a concept comes back with an internal id of 0:
  that only means the terminology service has no extra data for it. Use its `code` and `system` as normal.

Example answer (shortened):

```json
{
  "data": {
    "expandTerminologyValueSetByUrl": {
      "url": "https://hms.drgodly.com/fhir/ValueSet/kumaran-lab-profiles",
      "title": "Kumaran laboratory: Profiles",
      "total": 8,
      "offset": 0,
      "concepts": [
        {
          "code": "24325-3",
          "display": "Hepatic function 2000 panel - Serum or Plasma",
          "system": "http://loinc.org",
          "definition": null,
          "synonyms": ["Liver Function Test (LFT)"]
        }
      ]
    }
  }
}
```

### 4.2 Check a code against a value set

```graphql
query CheckCode($url: String!, $system: String!, $code: String!) {
  validateCodeInValueSet(url: $url, system: $system, code: $code) {
    result
    message
    display
  }
}
```

`result: true` means the code is in the set. A code outside the set is a normal `result: false`, not an error. Use it
on the model's final answer, or let the tool run it for you (section 5).

## 5. Designing the retrieval tool

Give the model **one search tool**, and run the check yourself in code. The tool serves every list in the request (lab tests,
medicines, scans) through its `value_set` argument; say in its description which list is for what.

```json
{
  "name": "search_clinic_codes",
  "description": "Find the clinic's codes for lab tests and medicines. Search by the everyday name or a short term (for example 'liver', 'LFT', 'sugar', or a brand or generic name such as 'rabeprazole'). Returns code, system, official name, definition and everyday names. Only codes returned here may be suggested.",
  "input_schema": {
    "type": "object",
    "properties": {
      "value_set": { "type": "string", "enum": ["<the urls from the request>"] },
      "query":     { "type": "string", "maxLength": 80 },
      "limit":     { "type": "integer", "minimum": 1, "maximum": 25, "default": 10 },
      "offset":    { "type": "integer", "minimum": 0, "default": 0 }
    },
    "required": ["value_set"]
  }
}
```

Rules the tool code (not the model) must enforce:

| Rule | Value | Why |
|---|---|---|
| URL allowlist | only URLs in `valueSets` of this request | the model must not read other lists |
| Page size | `limit` at most 25 (the gateway caps nothing and the FHIR server refuses more than 200) | keeps answers small |
| Calls per consultation | about 6 tool calls, then stop and answer | cost, latency and the rate limit below |
| Timeout | 5 seconds per call | the doctor is waiting |
| Retries | one retry on a timeout or a 5xx, none on 4xx | a 4xx will not fix itself |
| Query text | at most 80 characters, clinical terms only | see section 9 |
| Result size | return at most the 25 concepts and shorten `definition` to about 200 characters in the tool result | token budget |

**Small lists need no tool.** The section sets (from 1 to 108 concepts) and the scan list (10) are small enough to read
whole at the start of the request (`limit: 100`, no `q`, page on for more) and put in the prompt: one call, no tool loop, and
the list is the same for the whole run. The two **master** sets (206 lab tests, 147 medicines) are bigger: try them first
with the tool, and if the agent does better with a section, send only the sections that fit the consultation. Use the tool
when a list is too big for the prompt (for example the 6,000 LOINC document types, or a future ICD-10 list). Both paths use
the same query.

**Paging a whole set:** call with `offset` 0, 100, 200 ... until `offset + concepts.length >= total`. The FHIR server allows at most
200 per page.

## 6. Errors: what comes back and how to read it

Errors come in **two layers**. Check the HTTP status first, then the body.

### 6.1 Layer 1: refused before GraphQL runs (HTTP status is not 200)

The token check and the rate limit run in front of GraphQL, so they answer with a plain HTTP error and a small JSON body.
There is **no `errors` array** here and no `data`.

```http
HTTP/1.1 401 Unauthorized
{ "detail": "Token expired" }
```

`detail` is one of `Missing authentication token`, `Token expired`, `Invalid token`, `Invalid or expired token`.

```http
HTTP/1.1 429 Too Many Requests
Retry-After: 60
X-RateLimit-Limit: 400
X-RateLimit-Remaining: 0
X-RateLimit-Window: 60
{ "detail": "Rate limit exceeded. Please slow down." }
```

A 5xx from a proxy or a crash may have no JSON body at all, so parse defensively.

### 6.2 Layer 2: GraphQL ran and reported a problem (HTTP 200 with an `errors` array)

```json
{
  "data": null,
  "errors": [
    {
      "message": "No ValueSet matches the given id/url(+version).",
      "locations": [{ "line": 2, "column": 3 }],
      "path": ["expandTerminologyValueSetByUrl"],
      "extensions": { "code": 404 }
    }
  ]
}
```

- `message` is a readable sentence. Fine to log, **not** to show to the doctor as is.
- `path` says which field failed.
- `extensions.code` is the HTTP status of the failure behind it, **as a number** (404, not "NOT_FOUND").
- When the FHIR server explained itself, `extensions.operationOutcome` also holds its FHIR OperationOutcome. The agent
  does not need it; log it at most.
- `data` is `null` when the one field we ask for failed, which is the case for both queries here.
- Read the **first** error. Our two queries ask for one field, so there is one error.

Errors that have **no** `extensions.code` (a mistake in the query text or the variables, or an unexpected gateway fault):

```json
{ "data": null, "errors": [ { "message": "Variable '$limit' of required type 'Int!' was not provided.", "locations": [{ "line": 1, "column": 36 }] } ] }
```

```json
{ "data": null, "errors": [ { "message": "Unexpected error.", "path": ["expandTerminologyValueSetByUrl"] } ] }
```

The first is a bug in the tool (the query or variable types are wrong). The second is a gateway fault. Treat both as "list unavailable".

### 6.3 What each one means and what the agent does

| Where | Code | Meaning | What the agent does |
|---|---|---|---|
| HTTP status | 401 | token missing, invalid or expired | stop; tell the caller the session ended. Do not retry. |
| HTTP status | 429 | rate limit (`Retry-After` says how long) | wait the number of seconds if it is short, retry once, then answer without the tool |
| HTTP status | 5xx / no JSON | gateway or proxy failed | one retry, then answer without the tool |
| `extensions.code` | 404 | the value set URL is not loaded on this server | tell the model "this list is not available"; do not guess codes |
| `extensions.code` | 400 | for `validateCodeInValueSet`: the value set URL is unknown | same as 404 |
| `extensions.code` | 403 | the user may not read terminology | stop; report |
| `extensions.code` | 422 | invalid input (for example `limit` above 200) | a bug in the tool; fix it, do not retry |
| `extensions.code` | 5xx | the FHIR server failed behind the gateway | one retry, then answer without the tool |
| none | none | bad query or variables, or "Unexpected error." | log it; answer without the tool |

If the tool cannot be used, the agent still writes the SOAP note. It simply suggests **no** coded tests (the doctor adds
them by hand). It must never invent a code.

### 6.4 One function that reads all of it

Use a single helper so every call classifies errors the same way:

```python
import httpx

class GatewayError(Exception):
    def __init__(self, kind: str, status: int | None = None, retry_after: int | None = None):
        self.kind, self.status, self.retry_after = kind, status, retry_after   # kind: auth | rate_limited | not_found | forbidden | bad_request | unavailable

async def gql(http: httpx.AsyncClient, url: str, headers: dict, query: str, variables: dict) -> dict:
    try:
        r = await http.post(url, json={"query": query, "variables": variables}, headers=headers)
    except httpx.HTTPError:
        raise GatewayError("unavailable")                       # timeout, connection refused
    # Layer 1: refused before GraphQL (plain HTTP error, body is {"detail": ...} or not JSON at all)
    if r.status_code == 401:
        raise GatewayError("auth", 401)
    if r.status_code == 429:
        raise GatewayError("rate_limited", 429, int(r.headers.get("Retry-After", "60")))
    if r.status_code >= 400:
        raise GatewayError("unavailable", r.status_code)
    try:
        body = r.json()
    except ValueError:
        raise GatewayError("unavailable", r.status_code)
    # Layer 2: GraphQL answered 200 with an errors array
    errors = body.get("errors")
    if errors:
        code = (errors[0].get("extensions") or {}).get("code")     # a number, or None
        if code in (404, 400):
            raise GatewayError("not_found", code)
        if code == 403:
            raise GatewayError("forbidden", 403)
        if code == 422 or code is None:
            raise GatewayError("bad_request", code)
        raise GatewayError("unavailable", code)
    return body["data"]
```

`search_clinic_codes` (section 10) and `is_in_value_set` (section 13) call `gql(...)` and turn a `GatewayError` into the
tool result or the "drop the code" decision in the table above.

## 7. Limits to keep in mind

- **Rate limit.** The gateway allows 400 reads (queries) and 80 writes per minute **per user**, shared with everything the
  doctor does in the console in that minute. A few tool calls per consultation are fine; a loop is not. That is why
  section 5 caps the calls.
- **Size.** Prefer `limit` 10 with a `q` over reading everything when the list is big.
- **Time.** Each call is a round trip through the gateway to the FHIR server, usually well under a second.

## 8. Do not trust the model's codes

1. The tool result is the only source of codes. The agent builds each suggestion from `{system, code, display}` of a
   tool result. A code the model "remembers" is dropped.
2. Before returning, the agent may run `validateCodeInValueSet` on each suggested code (cheap, one call each; batch
   them if there are many).
3. The HMS server checks again when the doctor saves (the doctor presses "Save to patient record"): a code outside the
   value set is rejected. This is the check that counts. The agent's own check only saves the doctor a bad suggestion.
4. What goes into the saved ServiceRequest or MedicationRequest is the code and its system (for tests: LOINC
   `http://loinc.org`; for medicines: the clinic's `https://hms.drgodly.com/fhir/CodeSystem/kumaran-medicines`). The
   doctor-facing name is the clinic's everyday name (the test's clinic wording, the medicine's brand), not the official
   name. The HMS server accepts only those systems for a medicine (RxNorm and SNOMED CT are still accepted for older entries).

## 9. Privacy

- The tool's `query` is a clinical term only. Never put the patient's name, age, phone, id or a sentence from the
  conversation into it.
- Log the value set URL, the query length, the count and the timing. Do not log queries, concept lists or the token.
- Keep patient context out of the tool call entirely: it is not needed to look up a code.

## 10. Reference implementation (Python)

```python
import httpx

GATEWAY = "https://hms-api.drgodly.com/gql/fhir"   # from configuration, not hard-coded
MAX_LIMIT = 25

EXPAND = """
query ExpandValueSet($url: String!, $q: String, $limit: Int!, $offset: Int!) {
  expandTerminologyValueSetByUrl(url: $url, q: $q, limit: $limit, offset: $offset) {
    total
    concepts { code display system definition synonyms }
  }
}
"""

async def search_clinic_codes(token: str, request_id: str | None, allowed: set[str],
                              value_set: str, query: str | None = None,
                              limit: int = 10, offset: int = 0) -> dict:
    if value_set not in allowed:
        return {"error": "That list is not available for this request."}
    variables = {
        "url": value_set,
        "q": (query or "").strip()[:80] or None,
        "limit": max(1, min(limit, MAX_LIMIT)),
        "offset": max(0, offset),
    }
    headers = {"Authorization": f"Bearer {token}"}      # the token the agent endpoint received
    if request_id:
        headers["X-Request-ID"] = request_id
    try:
        async with httpx.AsyncClient(timeout=5.0) as http:
            data = await gql(http, GATEWAY, headers, EXPAND, variables)   # gql() is in section 6.4
    except GatewayError as e:
        # Map as in the table in section 6.3. Examples:
        if e.kind == "not_found":
            return {"error": "This list is not available."}
        return {"error": "The list could not be read."}
    page = data["expandTerminologyValueSetByUrl"]
    return {
        "total": page["total"],
        "concepts": [
            {**c, "definition": (c["definition"] or "")[:200]} for c in page["concepts"]
        ],
    }
```

## 11. Try it by hand

In the gateway's GraphQL playground, or with curl (use a real token; never paste one into chat or a ticket):

```bash
curl -s https://hms-api.drgodly.com/gql/fhir \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"query":"query($u:String!){expandTerminologyValueSetByUrl(url:$u,limit:5){total concepts{code display definition synonyms}}}",
       "variables":{"u":"https://hms.drgodly.com/fhir/ValueSet/kumaran-lab-tests"}}'
```

## 12. Open points to agree

- The request field name and shape for `valueSets` (section 2), and who adds it: the console sends the URLs, the HMS
  server forwards them to the agent.
- Prefetch or tool for the lists we have today (section 5). Suggested: prefetch for the small section sets and the scan
  list; test the two master sets (`kumaran-lab-tests`, `kumaran-medicines`) with the tool first, and fall back to one
  section when the full set does not work well.
- The clinic's 62 unpriced medicines and the scans are not in the new lists yet; both will arrive as new value sets.
- Translations (Hindi, Tamil names) exist in the database but are not returned yet. Ask if the agent needs them.
- Later: client credentials with token exchange instead of the doctor's token (the agent then acts as itself on the
  doctor's behalf).

Where the code lives: the gateway queries are in `fhir-gql/app/gql/fhir/terminology.py`; the console's own use of the
same query is `hms-console/src/modules/shared/server/terminology/value-sets.ts`; the value set files are in
`fhir-server/data/Kumaran/client-data` (`laboratory/generated/valuesets`, `medications/generated/terminology`); the older
sets are the `ValueSet-*.json` files directly in `fhir-server/data/Kumaran`. The loader is `fhir-server/app/terminology/import_`.

## 13. The whole flow, step by step

The agent does its work first, and only then are the codes checked. The check is done **by the agent's code, not by the
model**: a tool is something the model may choose not to call, and a safety check must run every time.

```
1  receive      conversation + valueSets[] + the doctor's token
2  generate     the model writes the SOAP note and may call search_clinic_codes (section 5) to find codes
3  propose      the model returns its answer in a fixed format, with coded items as {system, code, display}
4  check        the agent's CODE checks every proposed code (below)
5  repair       if any code is invalid, the agent tells the model which ones and why, and goes back to step 2
6  finish       when all codes pass, or the repair rounds are used up, return the result
```

### Step 4: check in code

For each proposed code:

1. **Seen in this run?** The agent keeps every `{system, code}` that a search tool result returned during this request.
   A code in that set came from the clinic's list, so it is valid. No call is needed.
2. **Not seen?** Call `validateCodeInValueSet(url, system, code)` (section 4.2). Only the codes the model did not get from
   the tool, which are exactly the ones that need checking, cost a call.
3. `result: true` keeps the code. `result: false`, or an error, marks it invalid.

### Step 5: repair loop (bounded)

- Send the model one short message: the invalid codes and the reason ("not in the clinic's list"), and ask it to choose
  again from the list (it may search again).
- At most **2 repair rounds**. Each round counts against the tool-call budget and the rate limit (section 7).
- After the last round, **drop every code that is still invalid**. Never keep an unchecked code, and never invent one to
  fill the gap. The item stays in the note as plain text, and the doctor adds the code by hand.
- If the check itself cannot run (401, 5xx, timeout), treat the codes as unchecked and drop them the same way.
  The doctor's final save is checked again by the HMS server (section 8), so this is a convenience, not the last line.

### A sketch of the code

```python
CHECK = """
query CheckCode($url: String!, $system: String!, $code: String!) {
  validateCodeInValueSet(url: $url, system: $system, code: $code) { result message }
}
"""

async def is_in_value_set(token, request_id, url, system, code) -> bool:
    headers = {"Authorization": f"Bearer {token}"}
    if request_id:
        headers["X-Request-ID"] = request_id
    try:
        async with httpx.AsyncClient(timeout=5.0) as http:
            data = await gql(http, GATEWAY, headers, CHECK, {"url": url, "system": system, "code": code})
    except GatewayError:
        return False                                  # cannot check: treat as not valid
    return bool(data["validateCodeInValueSet"]["result"])


MAX_REPAIR_ROUNDS = 2

async def run_consultation(ctx):          # ctx: token, request_id, value_set_url, conversation, seen_codes, ...
    answer = await model_turn(ctx)                         # steps 2 and 3
    for round_ in range(MAX_REPAIR_ROUNDS + 1):
        bad = []
        for item in answer.coded_items:                    # {system, code, display}
            key = (item.system, item.code)
            if key in ctx.seen_codes:                      # came from a tool result in this run
                continue
            if not await is_in_value_set(ctx.token, ctx.request_id, ctx.value_set_url, item.system, item.code):
                bad.append(item)
        if not bad:
            return answer                                  # step 6: all codes pass
        if round_ == MAX_REPAIR_ROUNDS:
            break
        answer = await model_turn(ctx, feedback=rejected_message(bad))   # step 5
    return answer.without(bad)                             # drop what is still invalid
```

`ctx.seen_codes` is filled by the search tool: after each successful call it adds `(system, code)` for every concept
returned. The model never writes to it.
