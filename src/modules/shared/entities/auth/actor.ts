/**
 * Who is acting on a request, and what is needed to call the FHIR gateway on their behalf. Plain data,
 * handed to every use case and service call (never stored in a singleton, because the server handles
 * many users' requests at the same time).
 *
 * There is deliberately no organisation id here: the gateway and the FHIR server read the tenant from
 * the token, so it can never be supplied (or forged) by the client.
 */
export interface Actor {
  /** The signed-in user's id (IAM `sub`). */
  userId: string;
  /** The JWT the gateway verifies (IAM's `jwt()` token): carries the permissions and the tenant. */
  token: string;
  /** Unique id of this request, sent as `X-Request-ID` so one id shows up in every system's log. */
  requestId: string;
}
