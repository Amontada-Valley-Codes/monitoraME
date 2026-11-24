import { connection } from "next/server";
import { OnboardingForm } from "@/features/auth/components/onboarding-form";
import { apiService } from "@/features/auth/services/auth.service";
import { ApiError } from "@/services/api";
import type { OnboardingRequest } from "@/shared/auth/lead-form";

export const instant = false;

export default async function OnboardingPage() {
  // This authenticated flow is request-time UI, not a page to prerender.
  await connection();

  async function handleOnboarding(data: OnboardingRequest) {
    "use server";
    try {
      await apiService.startOnboarding(data);
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        return { error: "Já existe uma solicitação de cadastro para este e-mail. Confira sua caixa de entrada ou tente novamente mais tarde." };
      }
      if (error instanceof ApiError && [400, 422].includes(error.status)) {
        return { error: "Confira os dados informados e tente iniciar o cadastro novamente." };
      }
      return { error: "Não foi possível iniciar o cadastro agora. Tente novamente em instantes." };
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-6 bg-slate-50">
      <OnboardingForm onSubmitAction={handleOnboarding} />
    </div>
  );
}
