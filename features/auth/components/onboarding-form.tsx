"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { LeadCaptureFormCard } from "@/shared/auth/lead-capture-form-card";
import { LEAD_FORM_DEFAULTS, toOnboardingRequest, type OnboardingRequest } from "@/shared/auth/lead-form";
import { isValidBrazilianPhone } from "@/shared/auth/phone";
import Link from "next/link";
import { toast } from "sonner";

const onboardingSchema = z.object({
  name: z.string().min(3, "O nome deve ter pelo menos 3 caracteres"),
  email: z.string().email("E-mail inválido"),
  phone: z.string().refine(isValidBrazilianPhone, "Informe telefone com DDD (10 ou 11 numeros)."),
  emailContactConsent: z.boolean(),
  municipalityTceCode: z.string().regex(/^\d{3}$/u, 'Selecione um município.'),
});

type OnboardingFormData = z.infer<typeof onboardingSchema>;

interface OnboardingFormProps {
  onSubmitAction: (data: OnboardingRequest) => Promise<void | { error: string }>;
}

export function OnboardingForm({ onSubmitAction }: OnboardingFormProps) {
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<OnboardingFormData>({
    resolver: zodResolver(onboardingSchema),
    defaultValues: LEAD_FORM_DEFAULTS,
  });

  const handleFormSubmit = async (data: OnboardingFormData) => {
    try {
      setLoading(true);
      const result = await onSubmitAction(toOnboardingRequest(data));
      if (result?.error) {
        toast.error(result.error);
        return;
      }
      toast.success("Link de ativação enviado! Verifique o seu e-mail.");
    } catch {
      toast.error("Não foi possível iniciar o cadastro agora. Tente novamente em instantes.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto">
      <LeadCaptureFormCard
        control={control}
        errors={errors}
        isSubmitting={loading}
        onSubmit={handleSubmit(handleFormSubmit)}
        register={register}
        title="Iniciar cadastro"
        description="Informe seus dados básicos para receber o link de acesso seguro."
      />
      <div className="mt-6 text-center text-sm text-muted-foreground">
        Já tem uma conta? <Link href="/login" className="font-semibold text-primary underline-offset-4 hover:underline">Faça login</Link>
      </div>
    </div>
  );
}
