import type { Metadata } from "next";
import { AccountForms } from "@/components/admin/AccountForms";
import { TwoFactorSettings } from "@/components/admin/TwoFactorSettings";
import { Card, Notice, PageHeader } from "@/components/admin/ui";
import { pendingSetup, requireStaff } from "@/lib/auth/guard";
import { ROLE_DESCRIPTIONS, ROLE_LABELS, requiresTwoFactor } from "@/lib/auth/roles";

export const metadata: Metadata = { title: "My account" };

export default async function AccountPage() {
  const staff = await requireStaff({ allowSetup: true });
  const setup = pendingSetup(staff);

  return (
    <>
      <PageHeader code="GW · MY ACCOUNT" title="My" emphasis="account." description={`${staff.email} · ${ROLE_LABELS[staff.role]}: ${ROLE_DESCRIPTIONS[staff.role]}`} />

      {(setup.password || setup.twoFactor) && (
        <Notice tone="warn" className="mb-5">
          <strong className="block">Finish setting up your account to open the console</strong>
          <ol className="mb-0 mt-1 list-decimal pl-5">
            {setup.password && <li>Replace your temporary password with your own.</li>}
            {setup.twoFactor && <li>Turn on two-factor authentication (required for your role).</li>}
          </ol>
        </Notice>
      )}

      <div className="grid grid-cols-1 items-start gap-5 min-[1200px]:grid-cols-2">
        <AccountForms name={staff.name} passwordRequired={setup.password} />
        <Card
          code="2-STEP CHECK"
          title="Two-factor authentication"
          description="After your password, sign-in asks for a 6-digit code from an authenticator app on your phone (Google Authenticator, Microsoft Authenticator or similar)."
        >
          <TwoFactorSettings enabled={staff.twoFactorEnabled} required={requiresTwoFactor(staff.role)} blockedByPassword={setup.password} />
        </Card>
      </div>
    </>
  );
}
