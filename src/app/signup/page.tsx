import AccountForm from "@/components/AccountForm";

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const { next } = await searchParams;
  return <AccountForm mode="signup" next={next} />;
}
