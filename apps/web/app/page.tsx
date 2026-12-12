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
      </main>
      <footer className="relative z-10 px-6 pb-8 text-center text-sm text-nc-muted">
        Made by networknerd1337
      </footer>
    </div>
  );
}
