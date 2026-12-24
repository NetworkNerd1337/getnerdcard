import Link from "next/link";

export default function AdminNotFound() {
  return (
    <div className="py-12 text-center">
      <h1 className="font-display text-3xl font-semibold">User not found</h1>
      <p className="mt-2 text-nc-muted">The account was deleted, or the link is wrong. The audit log keeps the entries of deleted accounts.</p>
      <Link className="btn btn-primary mt-4" href="/admin/users">Back to the users</Link>
    </div>
  );
}
