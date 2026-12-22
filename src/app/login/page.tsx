import AccountForm from "@/components/AccountForm";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const { next } = await searchParams;
  return <AccountForm mode="login" next={next} />;
}
