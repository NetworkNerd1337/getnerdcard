const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://app.getnerdcard.com";

export default function HomePage() {
  return (
    <div className="relative flex min-h-screen flex-col">
      <div aria-hidden="true" className="bg-grid pointer-events-none absolute inset-0" />
      <main className="relative z-10 mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-6 py-16 text-center">
        <img src="/brand/wordmark.webp" alt="NerdCard. Connect. Share. Network." width={1186} height={752} className="w-full max-w-md" />
        <p className="mt-8 max-w-xl text-lg text-nc-muted">
          Digital business cards for people who build networks. The app is opening at app.getnerdcard.com.
        </p>
        <a className="btn btn-primary mt-8" href={appUrl}>Open the app</a>
        <section id="pricing" className="mt-16 w-full max-w-3xl text-left">
          <h2 className="font-display text-center text-3xl font-semibold">Plans</h2>
          <p className="mt-3 text-center text-nc-muted">One card is free. Pro is $4.99/mo or $49/yr. Pro Ultra is $8.99/mo or $89/yr. Your username shows the card you set as default.</p>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {[
              ["Free", "1 card"],
              ["Pro", "Up to 5 cards · $4.99/mo or $49/yr"],
              ["Pro Ultra", "Up to 10 cards · $8.99/mo or $89/yr"],
            ].map(([name, limit]) => (
              <article key={name} className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <h3 className="font-display text-xl text-cyan-300">{name}</h3>
                <p className="mt-2 text-sm text-nc-muted">{limit}</p>
              </article>
            ))}
          </div>
          <p className="mt-6 text-center"><a className="btn btn-primary" href={`${appUrl}/signup`}>Create your free card</a></p>
        </section>
      </main>
      <footer className="relative z-10 px-6 pb-8 text-center text-sm text-nc-muted">
        <p>Made by networknerd1337</p>
        <p className="mt-2 space-x-3">
          <a href="/privacy">Privacy</a>
          <a href="/terms">Terms</a>
          <a href="/cookies">Cookies</a>
          <a href="/acceptable-use">Acceptable use</a>
        </p>
      </footer>
    </div>
  );
}
