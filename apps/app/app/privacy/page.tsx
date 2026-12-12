export const metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <main id="content" className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="font-display text-4xl font-semibold">Privacy</h1>
      <p className="mt-4 text-nc-muted">
        This is a placeholder privacy notice for NerdCard, made by networknerd1337. The app stores the account email, profile fields you enter, a password hash, optional MFA secrets encrypted at rest, session records, and basic card analytics (views, saves, link taps). Profile photos are stored in the database. You can export or delete your account from Privacy & data after you sign in. A full policy will replace this page before launch.
      </p>
    </main>
  );
}
