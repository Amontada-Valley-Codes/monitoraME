import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { CompleteRegisterWrapper } from "@/features/auth/components/complete-register-wrapper";
import { ApiError, apiService } from "@/features/auth/services/auth.service";
import { completeAuthSchema, CompleteAuthFormData } from "@/features/auth/schemas/auth.schema";
import { DEFAULT_AFTER_ONBOARDING_PATH } from "@/shared/auth/config";
import { isValidReturnTo } from "@/shared/auth/return-to";

export const instant = false;

export default async function CompleteRegisterPage({ searchParams }: { searchParams: Promise<{ returnTo?: string }> }) {
  await connection();

  const cookieStore = await cookies();
  if (!cookieStore.has("access_token") && !cookieStore.has("refresh_token")) redirect("/?cta=lead");
  const requestedReturnTo = (await searchParams).returnTo;
  const destination = isValidReturnTo(requestedReturnTo) ? requestedReturnTo : DEFAULT_AFTER_ONBOARDING_PATH;
  
  let accessToken = cookieStore.get("access_token")?.value;
  if (!accessToken) {
    const refreshToken = cookieStore.get("refresh_token")?.value;
    if (!refreshToken) redirect("/?cta=lead");
    try {
      const refreshed = await apiService.refreshSession(refreshToken);
      accessToken = refreshed.accessToken;
      cookieStore.set("access_token", refreshed.accessToken, cookieOptions(60 * 15));
      cookieStore.set("refresh_token", refreshed.refreshToken, cookieOptions(60 * 60 * 24 * 7));
    } catch {
      redirect("/?cta=lead");
    }
  }

  let initialData: { name: string; email: string; phone: string | null } | undefined;
  try {
    initialData = await apiService.getOnboardingAccount(accessToken);
  } catch {
    redirect("/?cta=lead");
  }

  async function handleCompleteRegister(data: CompleteAuthFormData) {
    "use server";
    try {
      const parsed = completeAuthSchema.safeParse(data);
      if (!parsed.success) return { error: "Revise os dados informados e tente novamente." };

      const serverCookies = await cookies();
      let accessToken = serverCookies.get("access_token")?.value;
      if (!accessToken) {
        const refreshToken = serverCookies.get("refresh_token")?.value;
        if (!refreshToken) return { error: "Sua sessão expirou. Solicite um novo link de acesso." };
        const refreshed = await apiService.refreshSession(refreshToken);
        accessToken = refreshed.accessToken;
        serverCookies.set("access_token", refreshed.accessToken, cookieOptions(60 * 15));
        serverCookies.set("refresh_token", refreshed.refreshToken, cookieOptions(60 * 60 * 24 * 7));
      }

      await apiService.completeOnboarding({
        name: parsed.data.name,
        cpf: parsed.data.cpf,
        email: parsed.data.email,
        phone: parsed.data.phone,
        password: parsed.data.senha,
      }, accessToken);
      const loginResponse = await apiService.login({ email: parsed.data.email, password: parsed.data.senha });
      serverCookies.set("access_token", loginResponse.accessToken, cookieOptions(60 * 15));
      serverCookies.set("refresh_token", loginResponse.refreshToken, cookieOptions(60 * 60 * 24 * 7));
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.status === 409) return { error: "Este CPF já está cadastrado ou a conta já foi concluída." };
        return { error: error.message };
      }
      throw error;
    }
    redirect(destination);
  }

  return (
    <CompleteRegisterWrapper 
      initialData={{
        name: initialData?.name ?? "",
        email: initialData?.email ?? "",
        phone: initialData?.phone ?? "",
      }} 
      onSubmitAction={handleCompleteRegister} 
    />
  );
}

function cookieOptions(maxAge: number) {
  return { httpOnly: true, secure: process.env.NODE_ENV === "production", path: "/", maxAge, sameSite: "lax" as const };
}