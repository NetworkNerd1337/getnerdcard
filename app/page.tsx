export default function Home() {
  return (
    <div className="relative flex flex-1 flex-col overflow-hidden">
      {/* Background: grid + soft glows */}
      <div aria-hidden="true" className="bg-grid pointer-events-none absolute inset-0" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/3 h-[28rem] w-[28rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-500/15 blur-3xl sm:h-[40rem] sm:w-[40rem]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 right-0 h-72 w-72 translate-x-1/3 translate-y-1/3 rounded-full bg-indigo-500/10 blur-3xl"
      />

      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 py-16 text-center sm:px-8">
        <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-cyan-400/25 bg-cyan-400/5 px-4 py-1.5 font-mono text-xs uppercase tracking-[0.2em] text-cyan-300">
          <span className="h-1.5 w-1.5 rounded-full bg-cyan-300 shadow-[0_0_8px_2px_rgba(103,232,249,0.6)]" />
          Digital business cards
        </div>

        <h1 className="bg-gradient-to-br from-white via-slate-100 to-cyan-300 bg-clip-text text-5xl font-bold tracking-tight text-transparent sm:text-7xl md:text-8xl">
          NerdCard
        </h1>

        <p className="mt-6 max-w-xl text-balance text-lg leading-relaxed text-slate-300 sm:text-xl md:text-2xl">
          Your digital business card, built by a network nerd.
        </p>

        <div className="mt-10 h-px w-24 bg-gradient-to-r from-transparent via-cyan-400/60 to-transparent" />

        <p className="mt-8 font-mono text-sm tracking-wide text-slate-400 sm:text-base">
          Coming soon to{" "}
          <span className="text-cyan-300">getnerdcard.com</span>
        </p>
      </main>

      <footer className="relative z-10 px-6 pb-8 text-center text-xs text-slate-500">
        &copy; {new Date().getFullYear()} NerdCard
      </footer>
    </div>
  );
}
