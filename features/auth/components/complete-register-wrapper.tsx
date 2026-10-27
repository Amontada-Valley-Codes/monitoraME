"use client";

import { RegisterForm } from "@/features/auth/components/register-form";
import { CompleteAuthFormData } from "@/features/auth/schemas/auth.schema";
import { AuthPageShell } from "@/components/auth-page-shell";

interface CompleteRegisterWrapperProps {
  initialData?: Partial<CompleteAuthFormData>;
  onSubmitAction: (data: CompleteAuthFormData) => Promise<{ error?: string } | void>;
}

export function CompleteRegisterWrapper({ initialData, onSubmitAction }: CompleteRegisterWrapperProps) {
  return (
    <AuthPageShell completion>
      <RegisterForm mode="complete" defaultValues={initialData} onSubmitAction={onSubmitAction} />
    </AuthPageShell>
  );
}