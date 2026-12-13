export const metadata = { title: "Contacts / Leads" };

export default function ContactsPage() {
  return (
    <div>
      <h1 className="page-title">Contacts / Leads</h1>
      <div className="empty-state mt-4">
        <p className="font-display text-lg font-semibold text-nc-ink">No leads yet</p>
        <p className="mt-2 text-sm">Lead capture is not in this version. When someone saves your card, it still counts in Analytics.</p>
      </div>
    </div>
  );
}
