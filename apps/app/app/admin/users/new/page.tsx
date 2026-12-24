import { CreateUserForm } from "@/components/create-user-form";
import { adminPage } from "@/lib/admin-page";

export const metadata = { title: "Create user" };

export default async function NewUserPage() {
  if (!(await adminPage())) return null;
  return <CreateUserForm />;
}
