import { ContactForm } from "@/components/contact-form";

export const metadata = { title: "Help & support" };

export default function HelpPage() {
  return (
    <div>
      <h1 className="page-title">Help & support</h1>
      <p className="mt-2 text-nc-muted">Questions go to the maintainer. Security issues should follow the repository security policy, not this form.</p>
      <ContactForm />
    </div>
  );
}
