import "server-only";

import {
  lastPage,
  type TableQuery,
} from "@/modules/shared/entities/table/search-params";
import {
  demoDepartments,
  demoStatuses,
  type DemoPatient,
} from "@/modules/console/entities/demo-patients";

/**
 * In-memory stand-in for a real data source (the FHIR backend later). It does what the real one
 * must do for a server-side table: filter, sort, count and return ONE page for a validated query.
 */

// Deterministic, so the sample data is identical on every request.
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FIRST = ["Aarav", "Meera", "Rohan", "Ananya", "Vikram", "Priya", "Karthik", "Divya", "Arjun", "Lakshmi", "Suresh", "Nithya", "Imran", "Fatima", "Joseph", "Maria", "Harish", "Kavya", "Manoj", "Revathi"];
const LAST = ["Sharma", "Iyer", "Nair", "Reddy", "Kumar", "Menon", "Pillai", "Das", "Khan", "Thomas", "Singh", "Rao", "Gupta", "Joshi", "Patel", "Naidu"];
const DOCTORS = ["Dr. Rao", "Dr. Fernandes", "Dr. Banerjee", "Dr. Subramanian", "Dr. Kapoor", "Dr. Varghese", "Dr. Hussain", "Dr. Mehta"];

const rand = mulberry32(2026);
const pick = <T>(list: readonly T[]) => list[Math.floor(rand() * list.length)];

const PATIENTS: DemoPatient[] = Array.from({ length: 240 }, (_, i) => {
  const day = new Date(Date.UTC(2026, 10, 30) - Math.floor(rand() * 180) * 86_400_000);
  return {
    id: `p-${i + 1}`,
    mrn: `MRN-${String(100000 + i * 7)}`,
    name: `${pick(FIRST)} ${pick(LAST)}`,
    department: pick(demoDepartments),
    doctor: pick(DOCTORS),
    status: pick(demoStatuses),
    lastVisit: day.toISOString().slice(0, 10),
  };
});

// Slight latency so the pending state is visible in the example. A real source has its own.
const DEMO_LATENCY_MS = 250;

export interface PatientsPage {
  rows: DemoPatient[];
  /** Rows matching the query, across all pages. */
  rowCount: number;
  /** The page actually returned (the requested one, clamped to the last page). */
  page: number;
}

export async function queryDemoPatients(query: TableQuery): Promise<PatientsPage> {
  await new Promise((resolve) => setTimeout(resolve, DEMO_LATENCY_MS));

  const needle = query.q.toLowerCase();
  let rows = PATIENTS.filter((p) => {
    if (needle && ![p.name, p.mrn, p.doctor].some((field) => field.toLowerCase().includes(needle))) return false;
    for (const [column, values] of Object.entries(query.filters)) {
      if (!values.includes(String(p[column as keyof DemoPatient]))) return false;
    }
    return true;
  });

  // Only whitelisted ids reach here (parseTableQuery), so indexing by id is safe.
  rows = [...rows].sort((a, b) => {
    for (const { id, desc } of query.sort) {
      const left = String(a[id as keyof DemoPatient]);
      const right = String(b[id as keyof DemoPatient]);
      const order = left.localeCompare(right, "en", { numeric: true });
      if (order) return desc ? -order : order;
    }
    return a.id.localeCompare(b.id, "en", { numeric: true }); // stable tie-break
  });

  const rowCount = rows.length;
  const page = Math.min(query.page, lastPage(rowCount, query.pageSize));
  const start = (page - 1) * query.pageSize;
  return { rows: rows.slice(start, start + query.pageSize), rowCount, page };
}

/** The first rows, unfiltered. Feeds the client-side example. */
export function getDemoPatients(limit: number): DemoPatient[] {
  return PATIENTS.slice(0, limit);
}
