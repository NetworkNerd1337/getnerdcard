import Link from "next/link";
import { ACCENTS } from "@/lib/constants";

export const metadata = { title: "Appearance" };

export default function AppearancePage() {
  return (
    <div className="panel p-6">
      <h1 className="page-title">Appearance</h1>
      <p className="mt-3 text-nc-muted">The Theme button switches this app between dark and light. It is in the header, and in the Menu on a phone. Your public card stays dark and uses one of these accents, chosen on Profile settings.</p>
      <ul className="mt-4 flex flex-wrap gap-3">
        {Object.entries(ACCENTS).map(([name, color]) => (
          <li key={name} className="flex items-center gap-2 text-sm capitalize"><span className="h-4 w-4 rounded-full" style={{ background: color }} />{name}</li>
        ))}
      </ul>
      <Link className="btn btn-primary mt-4" href="/dashboard/profile">Edit card accent</Link>
    </div>
  );
}
