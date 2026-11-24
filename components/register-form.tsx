"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { isRedirectError } from "next/dist/client/components/redirect-error"
import { zodResolver } from "@hookform/resolvers/zod"
import { CircleCheck, Eye, EyeOff, LoaderCircle } from "lucide-react"
import { useForm, useWatch, type Resolver } from "react-hook-form"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { CpfInput } from "@/components/cpf-input"
import { normalizeCpf } from "@/shared/lib/cpf"
import { authSchema, completeAuthSchema, validAuthFields, type AuthFormData, type CompleteAuthFormData } from "@/features/auth/schemas/auth.schema"

type RegisterFormProps =
  | { mode?: "register"; onSubmitAction: (data: AuthFormData) => Promise<void | { loginRequired?: boolean; error?: string }> }
  | { mode: "complete"; defaultValues: Partial<CompleteAuthFormData>; onSubmitAction: (data: CompleteAuthFormData) => Promise<void | { error?: string }> }

export function RegisterForm(props: RegisterFormProps) {
  const isCompletion = props.mode === "complete"
  const router = useRouter()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmation, setShowConfirmation] = useState(false)
  const { register, handleSubmit, control, formState: { errors } } = useForm<AuthFormData>({
    resolver: zodResolver(isCompletion ? completeAuthSchema : authSchema) as Resolver<AuthFormData>,
    defaultValues: isCompletion ? props.defaultValues : undefined,
  })
  const valid = validAuthFields(useWatch({ control }))

  async function submit(data: AuthFormData) {
    setIsSubmitting(true)
    try {
      const normalized = { ...data, cpf: normalizeCpf(data.cpf) }
      if (props.mode === "complete") {
        const result = await props.onSubmitAction({ ...normalized, phone: normalized.phone ?? "" })
        if (result?.error) {
          toast.error(result.error)
          return
        }
        toast.success("Cadastro concluído!")
        router.replace("/assinatura")
        return
      }
      const result = await props.onSubmitAction(normalized)
      if (result?.error) {
        toast.error(result.error)
        return
      }
      if (result?.loginRequired) {
        toast.success("Conta criada. Entre para escolher seu perfil.")
        router.replace("/login?returnTo=%2Fassinatura")
        return
      }
      toast.success("Conta criada com sucesso!")
      router.replace("/assinatura")
    } catch (error) {
      if (isRedirectError(error)) throw error
      toast.error("Não foi possível concluir a solicitação agora. Tente novamente em instantes.")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="mx-auto w-full max-w-100">
      <div className="mb-5 text-center sm:mb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-[1.75rem]">{isCompletion ? "Conclua seu cadastro" : "Crie sua conta"}</h1>
        <p className="mt-2 text-sm leading-5 text-muted-foreground">{isCompletion ? "Revise seus dados e defina uma senha para acessar sua conta." : "Cadastre-se para acompanhar oportunidades e dados públicos."}</p>
      </div>

      <form onSubmit={handleSubmit(submit)} noValidate className="space-y-3">
        <Field id="register-name" label="Nome completo" error={errors.name?.message} valid={valid.name}>
          <Input id="register-name" autoComplete="name" placeholder="Seu nome completo" aria-invalid={Boolean(errors.name)} className="h-10 rounded-lg bg-background pr-10" {...register("name")} />
        </Field>
        <Field id="register-cpf" label="CPF" error={errors.cpf?.message} valid={valid.cpf}>
          <CpfInput id="register-cpf" autoComplete="off" placeholder="000.000.000-00" aria-invalid={Boolean(errors.cpf)} className="h-10 rounded-lg bg-background pr-10" {...register("cpf")} />
        </Field>
        <Field id="register-email" label="E-mail" error={errors.email?.message} valid={valid.email}>
          <Input id="register-email" type="email" autoComplete="email" placeholder="email@exemplo.com" aria-invalid={Boolean(errors.email)} className="h-10 rounded-lg bg-background pr-10" {...register("email")} />
        </Field>
        {isCompletion && <Field id="register-phone" label="Telefone com DDD" error={errors.phone?.message} valid={false}>
          <Input id="register-phone" type="tel" autoComplete="tel" placeholder="(85) 99999-9999" aria-invalid={Boolean(errors.phone)} className="h-10 rounded-lg bg-background" {...register("phone")} />
        </Field>}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <PasswordField id="register-password" label="Senha" visible={showPassword} onToggle={() => setShowPassword(value => !value)} error={errors.senha?.message} valid={valid.senha}>
            <Input id="register-password" type={showPassword ? "text" : "password"} autoComplete="new-password" placeholder="Crie uma senha" aria-invalid={Boolean(errors.senha)} className="h-10 rounded-lg bg-background pr-16" {...register("senha")} />
          </PasswordField>
          <PasswordField id="register-confirm-password" label="Confirmar senha" visible={showConfirmation} onToggle={() => setShowConfirmation(value => !value)} error={errors.confirmarSenha?.message} valid={valid.confirmarSenha}>
            <Input id="register-confirm-password" type={showConfirmation ? "text" : "password"} autoComplete="new-password" placeholder="Repita a senha" aria-invalid={Boolean(errors.confirmarSenha)} className="h-10 rounded-lg bg-background pr-16" {...register("confirmarSenha")} />
          </PasswordField>
        </div>
        <p className="-mt-1 text-xs text-muted-foreground">Use ao menos 8 caracteres, uma letra maiúscula, um número e um símbolo.</p>

        <div>
          <label htmlFor="register-terms" className="flex cursor-pointer items-start gap-2.5 text-xs leading-5 text-muted-foreground">
            <input id="register-terms" type="checkbox" {...register("termos")} className="mt-0.5 size-4 rounded border-input accent-primary" />
            <span>Li e concordo com os <Link href="/termos-de-uso" className="font-semibold text-foreground underline underline-offset-2">Termos de Uso</Link> e a <Link href="/politica-de-privacidade" className="font-semibold text-foreground underline underline-offset-2">Política de Privacidade</Link>.</span>
          </label>
          {errors.termos && <p role="alert" className="mt-1 text-xs text-destructive">{errors.termos.message}</p>}
        </div>

        <Button type="submit" variant="secondary" className="h-11 w-full rounded-lg text-sm font-semibold" disabled={isSubmitting}>
          {isSubmitting ? <><LoaderCircle className="size-4 animate-spin" />Salvando...</> : isCompletion ? "Concluir e acessar" : "Criar conta"}
        </Button>
      </form>

      <p className="mt-5 text-center text-sm text-muted-foreground">
        Já tem uma conta? <Link href="/login" className="font-medium text-primary underline-offset-4 hover:underline">Entrar</Link>
      </p>
    </div>
  )
}

/** Sinal verde de campo preenchido corretamente; some quando há erro exibido. */
function ValidMark({ show, className }: { show: boolean; className: string }) {
  if (!show) return null
  return (
    <span className={`pointer-events-none absolute top-1/2 flex -translate-y-1/2 text-success ${className}`}>
      <CircleCheck className="size-4" aria-hidden="true" />
      <span className="sr-only">Preenchido corretamente</span>
    </span>
  )
}

function Field({ id, label, error, valid, children }: { id: string; label: string; error?: string; valid: boolean; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="text-sm font-medium text-foreground">{label}</label>
      <div className="relative">
        {children}
        <ValidMark show={valid && !error} className="right-3" />
      </div>
      {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
    </div>
  )
}

function PasswordField({ id, label, visible, onToggle, error, valid, children }: { id: string; label: string; visible: boolean; onToggle: () => void; error?: string; valid: boolean; children: React.ReactNode }) {
  return (
    <div className="min-w-0 space-y-1.5">
      <label htmlFor={id} className="text-sm font-medium text-foreground">{label}</label>
      <div className="relative">
        {children}
        <ValidMark show={valid && !error} className="right-10" />
        <button type="button" onClick={onToggle} aria-label={visible ? "Ocultar senha" : "Mostrar senha"} className="absolute right-1.5 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
          {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </div>
      {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
    </div>
  )
}
