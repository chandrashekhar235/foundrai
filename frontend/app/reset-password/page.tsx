import RecoveryForm from "@/components/auth/RecoveryForm";
export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  return <RecoveryForm token={typeof token === "string" ? token : ""} />;
}
