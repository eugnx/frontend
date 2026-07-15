import { AuthForm } from "@/components/auth-form";

type RegisterPageProps = {
  searchParams?: Promise<{
    next?: string;
  }>;
};

export default async function RegisterPage({
  searchParams,
}: RegisterPageProps) {
  const resolvedSearchParams = await searchParams;

  return <AuthForm mode="register" nextPath={resolvedSearchParams?.next} />;
}
