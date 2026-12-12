import { ContactForm } from "@/components/contact-form";

export const metadata = { title: "Help" };

export default function HelpPage() {
  return (
    <div>
      <h1 className="font-display text-3xl font-semibold">Help & support</h1>
      <p className="mt-2 text-nc-muted">Questions go to the maintainer. Security issues should follow the repository security policy, not this form.</p>
      <ContactForm />
    </div>
  );
}
