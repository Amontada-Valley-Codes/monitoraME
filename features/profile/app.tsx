"use client";

import { useState } from "react";

import { useCompanyProfile } from "./hooks/use-company-profile";
import { CompanyCadastralCard } from "./components/company-cadastral-card";
import { CompanyLocationCard } from "./components/company-location-card";
import { CompanyPreferencesCard } from "./components/company-preferences-card";
import { CompanyAccessCard } from "./components/company-access-card";
import { SavedOpportunitiesHistory } from "./components/saved-opportunities-history";
import {
  ProfileSectionNavigation,
  type ProfileSection,
} from "./components/profile-section-navigation";
import { CNAEItem } from "./domain/types";
import { Info, UserRound } from "lucide-react";

export default function ProfileApp() {
  const { profile, loading, saving, error, savePreferences } = useCompanyProfile();
  const [activeSection, setActiveSection] = useState<ProfileSection>("information");

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 text-sm text-muted-foreground">
        A carregar dados demonstrativos da empresa...
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="flex items-center justify-center h-64 text-sm text-destructive">
        Erro ao carregar o perfil: {error}
      </div>
    );
  }

  const handleSaveCnaes = async (cnaes: CNAEItem[]) => {
    await savePreferences({ cnaes, municipiosInteresse: profile.municipiosInteresse });
  };

  const handleSaveMunicipios = async (municipiosInteresse: string[]) => {
    await savePreferences({ cnaes: profile.cnaes, municipiosInteresse });
  };

  return (
    <main className="min-h-[calc(100dvh-var(--header-height))] bg-muted/20 px-4 py-5 sm:px-6 lg:px-8 lg:py-6">
      <div className="mx-auto grid w-full max-w-[90rem] items-start gap-5 lg:grid-cols-[19rem_minmax(0,1fr)]">
        <div className="lg:sticky lg:top-6 lg:self-start">
          <ProfileSectionNavigation
            profile={profile}
            activeSection={activeSection}
            onSectionChange={setActiveSection}
          />
        </div>

        <section className="min-w-0" aria-live="polite">
          {activeSection === "information" ? (
            <div
              id="profile-panel-information"
              role="tabpanel"
              aria-labelledby="profile-tab-information"
              className="overflow-hidden rounded-xl border bg-card shadow-sm"
            >
              <header className="flex min-h-20 items-center gap-3 border-b px-5 py-4 sm:px-6">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                  <UserRound className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-lg font-semibold">Informações da empresa</h2>
                  <p className="mt-0.5 text-sm text-muted-foreground">Dados cadastrais, acesso e preferências da conta.</p>
                </div>
              </header>

              <div className="space-y-5 p-4 sm:p-6">
                <div className="flex items-start gap-3 rounded-xl border border-primary/15 bg-primary/[0.05] px-4 py-3 text-xs text-muted-foreground">
                  <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                  <p>
                    <strong className="font-semibold text-foreground">Ambiente demonstrativo.</strong>{" "}
                    Os dados abaixo são exemplos tipados e não representam uma consulta oficial à Receita Federal.
                  </p>
                </div>

                <div className="grid gap-5 xl:grid-cols-12 xl:items-stretch">
                  <div className="xl:col-span-7 xl:[&>*]:h-full">
                    <CompanyCadastralCard profile={profile} />
                  </div>

                  <div className="xl:col-span-5 xl:[&>*]:h-full">
                    <CompanyAccessCard profile={profile} />
                  </div>

                  <div className="xl:col-span-7 xl:[&>*]:h-full">
                    <CompanyLocationCard profile={profile} onSaveCnaes={handleSaveCnaes} saving={saving} />
                  </div>

                  <div className="xl:col-span-5 xl:[&>*]:h-full">
                    <CompanyPreferencesCard profile={profile} onSaveMunicipios={handleSaveMunicipios} saving={saving} />
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div
              id="profile-panel-history"
              role="tabpanel"
              aria-labelledby="profile-tab-history"
            >
              <SavedOpportunitiesHistory />
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
