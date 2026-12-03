const points = [
  {
    title: "One sign-in",
    text: "Staff sign in once through DrGodly IAM, using the standard OAuth 2.1 / OpenID Connect authorization code flow with PKCE.",
  },
  {
    title: "Access by role",
    text: "What someone can open depends on their organisation and role in IAM, so a pharmacist and a billing clerk see different modules.",
  },
  {
    title: "Passwords stay in IAM",
    text: "The console never sees a password. It receives a verified identity from IAM and keeps its own short session.",
  },
];

export function AccessSection() {
  return (
    <section className="border-y border-(--dg-line) bg-(--dg-surface)">
      <div className="mx-auto w-full max-w-6xl px-5 py-16">
        <h2 className="mb-10 max-w-2xl text-3xl font-bold">Sign-in and access are handled once, for everything</h2>
        <dl className="grid gap-10 md:grid-cols-3">
          {points.map((p) => (
            <div key={p.title} className="space-y-2">
              <dt className="text-lg font-semibold">{p.title}</dt>
              <dd className="text-(--dg-muted)">{p.text}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
