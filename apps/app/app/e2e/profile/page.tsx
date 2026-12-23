import { PreviewShell } from "@/components/preview-shell";
import { LogoEditor } from "@/components/logo-editor";
import { ProfileForm } from "@/components/profile-form";
import type { ActionState } from "@/lib/action-state";
import type { UserRow } from "@/lib/schema";

export const dynamic = "force-dynamic";

const user = {
  id: "preview",
  email: "ada@example.com",
  pendingEmail: null,
  emailVerifiedAt: null,
  username: "ada",
  passwordHash: null,
  role: "user",
  status: "active",
  bootstrapKind: null,
  mfaRequired: false,
  firstName: "Ada",
  lastName: "Lovelace",
  displayName: "Ada Lovelace",
  pronouns: "she/her",
  jobTitle: "Network engineer",
  company: "Analytical Engines",
  bio: "Notes on the analytical engine.",
  location: "London",
  addressJson: null,
  phonesJson: [{ label: "Mobile", number: "+1 555 0100" }],
  websitesJson: [{ label: "Notes", url: "https://example.com" }],
  socialsJson: { github: "https://github.com/ada" },
  visibilityJson: null,
  cardThemeJson: { accent: "cyan" },
  preferencesJson: { productEmail: false },
  publicProfile: true,
  mfaMethod: null,
  totpSecretEnc: null,
  totpPendingEnc: null,
  totpLastStep: null,
  avatarUpdatedAt: null,
  termsAcceptedAt: null,
  termsVersion: null,
  planOverride: null,
  createdAt: "2026-12-12 00:00:00.000",
  updatedAt: "2026-12-12 00:00:00.000",
} as UserRow;

async function previewProfileAction(prev: ActionState, formData: FormData): Promise<ActionState> {
  "use server";
  void prev;
  void formData;
  return { ok: "Saved" };
}

async function previewRemove(formData: FormData): Promise<void> {
  "use server";
  void formData;
}

export default function ProfilePreview() {
  return (
    <PreviewShell>
      <div className="space-y-6">
        <div>
          <h1 className="page-title">Work</h1>
          <p className="mt-2 text-sm text-nc-muted">This persona is public at your username.</p>
        </div>
        <LogoEditor upload={previewProfileAction} remove={previewRemove} />
        <ProfileForm user={user} action={previewProfileAction} />
      </div>
    </PreviewShell>
  );
}
