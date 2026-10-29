import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Building2,
  CheckCircle2,
  ChevronRight,
  History,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  UserRound,
} from "lucide-react";

import type { CompanyProfileEntity } from "../domain/types";

export type ProfileSection = "information" | "history";

const sections = [
  {
    id: "information" as const,
    label: "Informações da empresa",
    shortLabel: "Informações",
    icon: UserRound,
  },
  {
    id: "history" as const,
    label: "Histórico de atividades",
    shortLabel: "Histórico",
    icon: History,
  },
];

type ProfileSectionNavigationProps = {
  profile: CompanyProfileEntity;
  activeSection: ProfileSection;
  onSectionChange: (section: ProfileSection) => void;
};

export function ProfileSectionNavigation({
  profile,
  activeSection,
  onSectionChange,
}: ProfileSectionNavigationProps) {
  const initial = profile.nomeFantasia.trim().charAt(0).toLocaleUpperCase("pt-BR") || "M";

  return (
    <aside className="space-y-4">
      <Card className="gap-0 overflow-hidden py-0 shadow-none">
        <div className="h-24 bg-primary/15 sm:h-28" aria-hidden="true" />

        <div className="px-5 pb-5">
          <div className="-mt-10 flex flex-col items-center text-center">
            <div className="grid size-20 shrink-0 place-items-center rounded-full border-4 border-card bg-primary text-2xl font-semibold text-primary-foreground shadow-sm">
              <span aria-hidden="true">{initial}</span>
              <span className="sr-only">Inicial de {profile.nomeFantasia}</span>
            </div>

            <div className="mt-3 min-w-0 w-full">
              <h1 className="truncate text-lg font-semibold tracking-tight">{profile.nomeFantasia}</h1>
              <p className="mt-1 truncate text-xs text-muted-foreground">{profile.razaoSocial}</p>
              <div className="mt-2 flex flex-wrap justify-center gap-2">
                <Badge className="gap-1 bg-success-soft text-success hover:bg-success-soft">
                  <CheckCircle2 className="size-3" aria-hidden="true" />
                  Validada
                </Badge>
                <Badge variant="secondary">{profile.porte}</Badge>
              </div>
            </div>
          </div>

          <dl className="mt-5 space-y-3 border-t pt-5 text-sm">
            <ProfileSummaryItem icon={Mail} label="E-mail" value={profile.contato} href={`mailto:${profile.contato}`} />
            <ProfileSummaryItem icon={Phone} label="Telefone" value={profile.telefone} href={`tel:${profile.telefone.replace(/\D/g, "")}`} />
            <ProfileSummaryItem icon={MapPin} label="Localização" value={`${profile.municipio} - ${profile.uf}`} />
            <ProfileSummaryItem icon={Building2} label="CNPJ" value={profile.cnpj} mono />
            <ProfileSummaryItem icon={ShieldCheck} label="Plano" value={`${profile.plano} · ${profile.valorPlano}`} />
          </dl>

          <Button
            type="button"
            variant="outline"
            className="mt-5 w-full"
            onClick={() => onSectionChange("information")}
          >
            <UserRound className="size-4" aria-hidden="true" />
            Ver informações
          </Button>
        </div>
      </Card>

      <Card className="gap-0 p-2 shadow-none">
        <nav aria-label="Seções do perfil">
          <div className="grid grid-cols-2 gap-1 lg:flex lg:flex-col" role="tablist" aria-label="Conteúdo do perfil">
          {sections.map(({ id, label, shortLabel, icon: Icon }) => {
            const active = activeSection === id;

            return (
              <button
                key={id}
                type="button"
                role="tab"
                id={`profile-tab-${id}`}
                aria-selected={active}
                aria-controls={`profile-panel-${id}`}
                onClick={() => onSectionChange(id)}
                className="flex min-h-11 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring lg:justify-start lg:px-3.5 data-[active=true]:bg-primary/10 data-[active=true]:text-primary"
                data-active={active}
              >
                <Icon className="size-4 shrink-0" aria-hidden="true" />
                <span className="sm:hidden lg:hidden">{shortLabel}</span>
                <span className="hidden sm:inline">{label}</span>
                <ChevronRight className="ml-auto hidden size-4 lg:block" aria-hidden="true" />
              </button>
            );
          })}
          </div>
        </nav>
      </Card>
    </aside>
  );
}

function ProfileSummaryItem({
  icon: Icon,
  label,
  value,
  href,
  mono,
}: {
  icon: typeof Mail;
  label: string;
  value: string;
  href?: string;
  mono?: boolean;
}) {
  return (
    <div className="flex items-start gap-3">
      <Icon className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
      <div className="min-w-0">
        <dt className="sr-only">{label}</dt>
        <dd className={`break-words text-muted-foreground ${mono ? "font-mono text-xs" : ""}`}>
          {href ? (
            <a href={href} className="transition-colors hover:text-foreground">{value}</a>
          ) : value}
        </dd>
      </div>
    </div>
  );
}
