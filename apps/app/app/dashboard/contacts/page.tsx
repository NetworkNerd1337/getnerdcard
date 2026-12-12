export const metadata = { title: "Contacts" };

export default function ContactsPage() {
  return (
    <div className="panel p-6">
      <h1 className="font-display text-3xl font-semibold">Contacts / Leads</h1>
      <p className="mt-3 text-nc-muted">Lead capture is not in this version. When someone saves your card, it still counts in analytics. A contacts inbox can be added later without changing the public URL.</p>
    </div>
  );
}
