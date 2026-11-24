'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Building2, Check, Copy, LoaderCircle, Plus, Save, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { CnaeAutocomplete } from '@/features/company-access/components/cnae-autocomplete';
import { formatCnpj } from '@/features/company-access/utils/formatters/formatCnpj';
import { BRAZILIAN_STATES, IBGE_UF_PREFIXES } from '@/features/company-access/domain/ibge';
import { apiRequest, ApiClientError } from '@/lib/http/api-client';
import type { OpportunityAccessDto } from '@/features/opportunities/access-types';
import { companyMatchingResources, companyMatchingService, type CompanyProfileDto, type MatchingProfileDto, type Offering, type PreferencesDto, type Region } from './services/company-matching.service';
import { isValidReturnTo } from '@/shared/auth/return-to';

const stateNames: Record<string, string> = { AC:'Acre',AL:'Alagoas',AP:'Amapá',AM:'Amazonas',BA:'Bahia',CE:'Ceará',DF:'Distrito Federal',ES:'Espírito Santo',GO:'Goiás',MA:'Maranhão',MT:'Mato Grosso',MS:'Mato Grosso do Sul',MG:'Minas Gerais',PA:'Pará',PB:'Paraíba',PR:'Paraná',PE:'Pernambuco',PI:'Piauí',RJ:'Rio de Janeiro',RN:'Rio Grande do Norte',RS:'Rio Grande do Sul',RO:'Rondônia',RR:'Roraima',SC:'Santa Catarina',SP:'São Paulo',SE:'Sergipe',TO:'Tocantins' };
const modalities = [
  { code: '1', name: 'Leilão eletrônico' },
  { code: '2', name: 'Diálogo competitivo' },
  { code: '3', name: 'Concurso' },
  { code: '4', name: 'Concorrência eletrônica' },
  { code: '5', name: 'Concorrência presencial' },
  { code: '6', name: 'Pregão eletrônico' },
  { code: '7', name: 'Pregão presencial' },
  { code: '8', name: 'Dispensa de licitação' },
  { code: '9', name: 'Inexigibilidade' },
  { code: '10', name: 'Manifestação de interesse' },
  { code: '11', name: 'Pré-qualificação' },
  { code: '12', name: 'Credenciamento' },
  { code: '13', name: 'Leilão presencial' },
  { code: '14', name: 'Inaplicabilidade da licitação' },
  { code: '15', name: 'Chamada pública' },
  { code: '16', name: 'Concorrência eletrônica internacional' },
  { code: '17', name: 'Concorrência presencial internacional' },
  { code: '18', name: 'Pregão eletrônico internacional' },
];
const emptyOffering = (): Offering => ({ description: '', keywords: [] });
const same = (left: unknown, right: unknown) => JSON.stringify(left) === JSON.stringify(right);
const displayCnaeCode = (code: string) => /^\d{7}$/.test(code) ? `${code.slice(0, 4)}-${code.slice(4, 5)}/${code.slice(5)}` : code;

async function copyCnae(value: string, label: string) {
  try {
    await navigator.clipboard.writeText(value);
    toast.success(`${label} copiado.`);
  } catch {
    toast.error(`Não foi possível copiar ${label.toLocaleLowerCase('pt-BR')}.`);
  }
}

type Loaded = { profile: CompanyProfileDto; matching: MatchingProfileDto; offerings: Offering[]; preferences: PreferencesDto; access: OpportunityAccessDto };
type ProfileSection = 'dados' | 'matching' | 'ofertas' | 'preferencias';
const profileSections: Array<{ id: ProfileSection; label: string }> = [
  { id: 'dados', label: 'Dados cadastrais' },
  { id: 'matching', label: 'Matching' },
  { id: 'ofertas', label: 'Produtos e serviços' },
  { id: 'preferencias', label: 'Preferências' },
];

async function loadResource<T>(label: string, path: string, request: () => Promise<T>): Promise<T> {
  try {
    return await request();
  } catch (cause) {
    if (cause instanceof ApiClientError) {
      const requestId = cause.requestId ? ` Código de suporte: ${cause.requestId}.` : '';
      if (cause.status === 401 || cause.status === 403) {
        throw new Error(`Falha ao consultar ${label} (${path}): acesso não autorizado (HTTP ${cause.status}).${requestId}`);
      }
      throw new Error(`Falha ao consultar ${label} (${path}): o serviço respondeu HTTP ${cause.status}. ${cause.message}${requestId}`);
    }
    // Fetch/network errors have no HTTP status or proxy request id. Keep their
    // generic message only; never attach request options, cookies or headers.
    throw new Error(`Falha de conexão ao consultar ${label} (${path}). ${cause instanceof Error ? cause.message : 'Tente novamente.'}`);
  }
}

function AnalyticsReturnButton({ returnTo }: { returnTo?: string }) {
  if (!isValidReturnTo(returnTo)) return null;
  return <Button asChild variant="outline" className="mb-2"><Link href={returnTo}><ArrowLeft />Voltar para a análise</Link></Button>;
}

export default function CompanyMatchingApp({ returnTo }: { returnTo?: string }) {
  const [data, setData] = useState<Loaded | null>(null);
  const canManage = data?.access.permissions.includes('MATCHING_MANAGE') ?? false;
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeSection, setActiveSection] = useState<ProfileSection>('dados');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [description, setDescription] = useState('');
  const [primaryCnae, setPrimaryCnae] = useState('');
  const [verifiedPrimaryCnae, setVerifiedPrimaryCnae] = useState<string | null>(null);
  const [secondaryCnaes, setSecondaryCnaes] = useState<string[]>([]);
  const [cnaeDescriptions, setCnaeDescriptions] = useState<Record<string, string>>({});
  const [cnaeSearch, setCnaeSearch] = useState('');
  const [offerings, setOfferings] = useState<Offering[]>([]);
  const [keywordDrafts, setKeywordDrafts] = useState<Record<number, string>>({});
  const [regions, setRegions] = useState<Region[]>([]);
  const [selectedUf, setSelectedUf] = useState('');
  const [selectedMunicipality, setSelectedMunicipality] = useState('');
  const [municipalities, setMunicipalities] = useState<Array<{ ibgeCode: string; name: string; uf: string }>>([]);
  const [municipalityError, setMunicipalityError] = useState<string | null>(null);
  const [selectedModalities, setSelectedModalities] = useState<string[]>([]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [profile, matching, offeringsResult, preferences, access] = await Promise.all([
        loadResource('dados cadastrais da empresa', companyMatchingResources.profile, companyMatchingService.getProfile),
        loadResource('perfil de matching', companyMatchingResources.matchingProfile, companyMatchingService.getMatchingProfile),
        loadResource('produtos e serviços', companyMatchingResources.offerings, companyMatchingService.getOfferings),
        loadResource('preferências de matching', companyMatchingResources.preferences, companyMatchingService.getPreferences),
        loadResource('permissões de oportunidades', companyMatchingResources.access, () => apiRequest<OpportunityAccessDto>(companyMatchingResources.access)),
      ]);
      const next = { profile, matching, offerings: offeringsResult.items, preferences, access };
      setData(next);
      setDescription(matching.description ?? '');
      setPrimaryCnae(profile.primaryCnae?.code ?? matching.cnaePrimaryCode);
      setSecondaryCnaes(profile.secondaryCnaes.map((item) => item.code));
      setCnaeDescriptions(Object.fromEntries([...(profile.primaryCnae ? [profile.primaryCnae] : []), ...profile.secondaryCnaes].map((item) => [item.code, item.description])));
      setOfferings(offeringsResult.items.map((item) => ({ ...item, keywords: [...item.keywords] })));
      setRegions(preferences.regions.map((region) => ({ ...region })));
      setSelectedModalities([...preferences.modalities]);
    } catch (cause) {
      setError(cause instanceof ApiClientError && cause.status === 403
        ? 'Sua função não tem permissão para consultar o perfil da empresa.'
        : cause instanceof Error ? cause.message : 'Não foi possível carregar o perfil da empresa.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { const timer = window.setTimeout(() => void load(), 0); return () => window.clearTimeout(timer); }, [load]);
  useEffect(() => {
    if (!selectedUf) return;
    const controller = new AbortController();
    fetch(`/api/ibge/municipalities?uf=${selectedUf}`, { signal: controller.signal, cache: 'force-cache' })
      .then(async (response) => {
        const body = await response.json() as { items?: Array<{ ibgeCode: string; name: string; uf: string }>; message?: string };
        if (!response.ok) throw new Error(body.message ?? 'Falha ao consultar municípios.');
        setMunicipalities(body.items ?? []);
      })
      .catch((cause: unknown) => { if (!controller.signal.aborted) setMunicipalityError(cause instanceof Error ? cause.message : 'Falha ao consultar municípios.'); });
    return () => controller.abort();
  }, [selectedUf]);

  const matchingChanged = Boolean(data && description !== (data.matching.description ?? ''));
  const cnaesChanged = Boolean(data && (primaryCnae !== (data.profile.primaryCnae?.code ?? data.matching.cnaePrimaryCode) || !same(secondaryCnaes, data.profile.secondaryCnaes.map((item) => item.code))));
  const offeringsChanged = Boolean(data && !same(offerings.map(({ description: label, keywords }) => ({ description: label, keywords })), data.offerings.map(({ description: label, keywords }) => ({ description: label, keywords }))));
  const preferencesChanged = Boolean(data && (!same(regions, data.preferences.regions) || !same(selectedModalities, data.preferences.modalities)));
  const updatedAt = useMemo(() => [data?.matching.updatedAt, data?.preferences.updatedAt, data?.profile.updatedAt].filter(Boolean).sort().at(-1), [data]);

  const saveMatching = async () => {
    if (!data) return;
    if (description.length > 150) { setError('A descrição da empresa aceita até 150 caracteres.'); return; }
    setSaving(true); setError(null); setNotice(null);
    try {
      await companyMatchingService.patchMatchingProfile({ description });
      await load(); setNotice('Perfil de matching salvo.');
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Não foi possível salvar o perfil. Seus dados continuam preenchidos.'); }
    finally { setSaving(false); }
  };

  const saveCnaes = async () => {
    if (!data) return;
    const previousPrimary = data.profile.primaryCnae?.code ?? data.matching.cnaePrimaryCode;
    if (!primaryCnae || secondaryCnaes.includes(primaryCnae) || new Set(secondaryCnaes).size !== secondaryCnaes.length) { setError('Confira o CNAE principal e remova códigos repetidos ou inválidos.'); return; }
    if (primaryCnae !== previousPrimary && verifiedPrimaryCnae !== primaryCnae.replace(/\D/gu, '')) { setError('Selecione o CNAE principal nos resultados do catálogo oficial.'); return; }
    setSaving(true); setError(null); setNotice(null);
    try {
      const patch: { primaryCnaeCode?: string; secondaryCnaeCodes?: string[] } = {};
      if (primaryCnae !== previousPrimary) patch.primaryCnaeCode = primaryCnae;
      if (!same(secondaryCnaes, data.profile.secondaryCnaes.map((item) => item.code))) patch.secondaryCnaeCodes = secondaryCnaes;
      if (Object.keys(patch).length) await companyMatchingService.patchProfile(patch);
      await load(); setNotice('CNAEs cadastrados atualizados.');
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Não foi possível atualizar os CNAEs. Seus dados continuam preenchidos.'); }
    finally { setSaving(false); }
  };

  const saveOfferings = async () => {
    setError(null); setNotice(null);
    if (Object.values(keywordDrafts).some((keyword) => keyword.trim())) { setError('Adicione ou apague as palavras-chave digitadas antes de salvar.'); return; }
    if (offerings.length > 50) { setError('Cadastre no máximo 50 produtos e serviços.'); return; }
    const invalid = offerings.findIndex((item) => !item.description.trim() || item.description.length > 300 || item.keywords.length > 20 || item.keywords.some((keyword) => !keyword.trim() || keyword.length > 50));
    if (invalid >= 0) { setError(`Revise o item ${invalid + 1}: descrição até 300 caracteres e até 20 palavras-chave de no máximo 50 caracteres.`); return; }
    if (new Set(offerings.map((item) => item.description.trim().toLocaleLowerCase('pt-BR'))).size !== offerings.length) { setError('As descrições dos produtos e serviços não podem se repetir.'); return; }
    setSaving(true);
    try { await companyMatchingService.replaceOfferings(offerings.map(({ description: label, keywords }) => ({ description: label.trim(), keywords: keywords.map((word) => word.trim()) }))); await load(); setNotice('Produtos e serviços salvos.'); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Não foi possível salvar as ofertas. Seus dados continuam preenchidos.'); }
    finally { setSaving(false); }
  };

  const savePreferences = async () => {
    setError(null); setNotice(null);
    if (regions.length > 100) { setError('Selecione no máximo 100 regiões.'); return; }
    if (selectedModalities.length > 18 || selectedModalities.some((code) => !modalities.some((modality) => modality.code === code))) { setError('Selecione modalidades válidas.'); return; }
    if (regions.some((region) => !BRAZILIAN_STATES.includes(region.uf as typeof BRAZILIAN_STATES[number]) || (region.ibgeCode !== null && (!/^\d{7}$/u.test(region.ibgeCode) || !region.ibgeCode.startsWith(IBGE_UF_PREFIXES[region.uf as keyof typeof IBGE_UF_PREFIXES]))))) { setError('Confira os códigos IBGE: devem ter 7 dígitos e corresponder à UF escolhida.'); return; }
    setSaving(true);
    try {
      const body: { regions?: Region[]; modalities?: string[] } = {};
      if (!same(regions, data?.preferences.regions)) body.regions = regions;
      if (!same(selectedModalities, data?.preferences.modalities)) body.modalities = selectedModalities;
      if (Object.keys(body).length) await companyMatchingService.patchPreferences(body);
      await load(); setNotice('Preferências de matching salvas.');
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Não foi possível salvar as preferências.'); }
    finally { setSaving(false); }
  };

  const saveChanges = async () => {
    if (!data || !data.access.permissions.includes('MATCHING_SUBMIT')) return;
    if (Object.values(keywordDrafts).some((keyword) => keyword.trim())) { setError('Adicione ou apague as palavras-chave digitadas antes de salvar.'); return; }
    if (description.length > 150 || (offeringsChanged && offerings.some((item) => !item.description.trim()))) {
      setError('Revise a descrição e os produtos ou serviços antes de salvar.');
      return;
    }
    setSaving(true); setError(null); setNotice(null);
    try {
      if (cnaesChanged) {
        if (!primaryCnae || secondaryCnaes.includes(primaryCnae) || (primaryCnae !== (data.profile.primaryCnae?.code ?? data.matching.cnaePrimaryCode) && verifiedPrimaryCnae !== primaryCnae.replace(/\D/gu, ''))) throw new Error('Selecione um CNAE principal válido no catálogo.');
        await companyMatchingService.patchProfile({ primaryCnaeCode: primaryCnae, secondaryCnaeCodes: secondaryCnaes });
      }
      if (matchingChanged) await companyMatchingService.patchMatchingProfile({ description });
      if (offeringsChanged) await companyMatchingService.replaceOfferings(offerings.map(({ description: label, keywords }) => ({ description: label.trim(), keywords: keywords.map((word) => word.trim()) })));
      if (preferencesChanged) await companyMatchingService.patchPreferences({ regions, modalities: selectedModalities });
      const result = await companyMatchingService.submitMatchingProfile();
      await load();
      setNotice(`Alterações salvas. Matching: ${result.status.toLowerCase()} (versão ${result.profileVersion}).`);
    } catch (cause) {
      if (cause instanceof ApiClientError && cause.status === 400) {
        const details = cause.details as { pending?: Array<{ fields?: string[] }> } | undefined;
        const labels: Record<string, string> = { primaryCnaeCode: 'CNAE principal válido e descrito', description: 'descrição da atividade', productsAndServices: 'produto ou serviço' };
        const pending = details?.pending?.flatMap((item) => item.fields ?? []) ?? [];
        setError(pending.length ? `Complete o perfil: ${[...new Set(pending)].map((field) => labels[field] ?? field).join(', ')}.` : cause.message);
      } else setError(cause instanceof Error ? cause.message : 'Não foi possível salvar e submeter o perfil.');
    } finally { setSaving(false); }
  };

  const addRegion = () => {
    if (!BRAZILIAN_STATES.includes(selectedUf as typeof BRAZILIAN_STATES[number]) || (selectedMunicipality && !municipalities.some((municipality) => municipality.ibgeCode === selectedMunicipality))) return;
    const region: Region = { uf: selectedUf, ibgeCode: selectedMunicipality || null };
    if (regions.some((item) => item.uf === region.uf && item.ibgeCode === region.ibgeCode)) return;
    if (regions.length >= 100) { setError('O limite é de 100 regiões.'); return; }
    setRegions((current) => [...current, region]); setError(null);
  };

  const removeOffering = (index: number) => {
    if (offerings.length === 1 && data?.offerings.length && !window.confirm('Remover a última oferta? Ao salvar, items: [] apagará todas as ofertas cadastradas.')) return;
    setOfferings((current) => current.filter((_, itemIndex) => itemIndex !== index));
    setKeywordDrafts({});
  };

  const addOfferingKeyword = (index: number) => {
    const keyword = keywordDrafts[index]?.trim() ?? '';
    if (!keyword) return;
    if (keyword.length > 50) { setError('Cada palavra-chave pode ter no máximo 50 caracteres.'); return; }
    const currentKeywords = offerings[index]?.keywords ?? [];
    if (currentKeywords.length >= 20) { setError('Cada produto ou serviço aceita até 20 palavras-chave.'); return; }
    if (currentKeywords.some((current) => current.toLocaleLowerCase('pt-BR') === keyword.toLocaleLowerCase('pt-BR'))) {
      setError('Essa palavra-chave já foi adicionada ao item.');
      return;
    }
    setOfferings((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, keywords: [...item.keywords, keyword] } : item));
    setKeywordDrafts((current) => ({ ...current, [index]: '' }));
    setError(null);
  };

  const removeOfferingKeyword = (offeringIndex: number, keywordIndex: number) => {
    setOfferings((current) => current.map((item, itemIndex) => itemIndex === offeringIndex
      ? { ...item, keywords: item.keywords.filter((_, index) => index !== keywordIndex) }
      : item));
    setError(null);
  };

  if (loading) return <main className="mx-auto max-w-6xl space-y-5 p-4 sm:p-8"><AnalyticsReturnButton returnTo={returnTo} /><Skeleton className="h-10 w-80" /><Skeleton className="h-44 w-full" /><Skeleton className="h-72 w-full" /></main>;
  if (!data) return <main className="mx-auto max-w-3xl space-y-4 p-4 py-10 sm:p-8"><AnalyticsReturnButton returnTo={returnTo} /><Alert variant="destructive"><AlertTitle>Não foi possível carregar o perfil</AlertTitle><AlertDescription>{error}</AlertDescription></Alert><Button variant="outline" onClick={() => void load()}>Tentar novamente</Button><p className="text-sm text-muted-foreground">Se sua conta ainda não estiver vinculada a uma empresa, inicie o cadastro em <a className="text-primary underline" href="/request-access/company">Cadastrar empresa</a>.</p></main>;

  return <main className="min-h-[calc(100dvh-var(--header-height))] w-full min-w-0 max-w-full overflow-x-clip bg-muted/25 px-3 py-4 sm:px-7 sm:py-6 lg:px-10">
    <div className="mx-auto w-full min-w-0 max-w-7xl space-y-5 sm:space-y-6">
      <AnalyticsReturnButton returnTo={returnTo} />
      <header className="overflow-hidden rounded-md bg-card shadow-sm">
        <div className="flex min-w-0 flex-wrap items-center gap-3 px-3 py-4 sm:gap-4 sm:px-7 sm:py-6">
          <div className="grid size-12 shrink-0 place-items-center rounded-md bg-primary/10 text-primary sm:size-14"><Building2 className="size-6" aria-hidden="true" /></div>
          <div className="min-w-0 flex-1"><h1 className="wrap-break-word text-xl font-semibold tracking-tight sm:text-2xl">{data.profile.tradeName || data.profile.legalName}</h1><div className="mt-1 flex min-w-0 flex-wrap items-center gap-1 text-sm text-muted-foreground"><span className="min-w-0 wrap-break-word">{data.profile.legalName} · CNPJ {formatCnpj(data.profile.cnpj)}</span><Button type="button" variant="ghost" size="icon-sm" className="size-9 shrink-0 sm:size-7" aria-label="Copiar CNPJ da empresa" title="Copiar CNPJ" onClick={() => void copyCnae(formatCnpj(data.profile.cnpj), 'CNPJ')}><Copy className="size-3.5" /></Button></div></div>
        </div>
        <nav className="grid min-w-0 grid-cols-2 gap-1 border-t p-2 sm:flex sm:flex-wrap sm:px-6 sm:py-2" aria-label="Seções do perfil">
          {profileSections.map((section) => <Button key={section.id} type="button" size="sm" variant={activeSection === section.id ? 'secondary' : 'ghost'} className="h-auto min-h-10 min-w-0 whitespace-normal px-2 text-center text-xs leading-tight sm:w-auto sm:px-3" aria-pressed={activeSection === section.id} onClick={() => setActiveSection(section.id)}>{section.label}</Button>)}
        </nav>
      </header>
      {error && <Alert variant="destructive"><AlertTitle>Não foi possível concluir</AlertTitle><AlertDescription>{error}</AlertDescription></Alert>}
      {notice && <Alert><Check className="size-4" /><AlertTitle>{notice}</AlertTitle></Alert>}
      {!canManage && <Alert><AlertTitle>Perfil em modo de consulta</AlertTitle><AlertDescription>Sua função pode consultar esses dados, mas não pode editá-los. Proprietários e gerentes podem salvar alterações.</AlertDescription></Alert>}

      <div className="grid min-w-0 items-start gap-5 sm:gap-6 lg:grid-cols-[minmax(0,1fr)_17rem]">
      <div className="min-w-0 space-y-5 sm:space-y-6">
      {activeSection === 'dados' && <Card className="w-full min-w-0 gap-5 border-0 shadow-sm">
        <CardHeader className="min-w-0"><CardTitle className="flex min-w-0 flex-wrap items-center gap-2"><Building2 className="size-5 shrink-0 text-primary" /><span className="wrap-break-word">Dados cadastrais legais</span></CardTitle><CardDescription className="wrap-break-word">Informações retornadas pela empresa autenticada. Para novo vínculo, use o fluxo de cadastro empresarial.</CardDescription></CardHeader>
        <CardContent className="grid min-w-0 gap-x-8 gap-y-5 sm:grid-cols-2">
          <ReadOnly label="Razão social" value={data.profile.legalName} /><ReadOnly label="Nome fantasia" value={data.profile.tradeName || '—'} /><ReadOnly label="CNPJ" value={formatCnpj(data.profile.cnpj)} /><ReadOnly label="Porte" value={data.profile.companySize} />
          <ReadOnly label="Papel nesta empresa" value={data.profile.currentUser.memberRole ?? 'Proprietário'} /><ReadOnly label="Plano" value={`${data.profile.subscription.plan ?? 'Sem plano'} · ${data.profile.subscription.status ?? 'sem assinatura'}`} />
          <p className="text-xs text-muted-foreground sm:col-span-2">O backend não oferece atualmente campos de PATCH para razão social, nome fantasia, endereço ou contatos; esses dados aparecem somente quando devolvidos pelo contrato de perfil.</p>
          <div className="space-y-4 border-t pt-4 sm:col-span-2">
            <div><h3 className="text-sm font-semibold">CNAEs cadastrados</h3><p className="mt-1 text-xs text-muted-foreground">Os CNAEs pertencem aos dados cadastrais da empresa e também são usados pelo matching.</p></div>
            <div className="min-w-0 overflow-hidden rounded-md border border-border/80">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-muted/30 px-4 py-3"><p className="text-sm font-semibold">Atividades econômicas <span className="ml-1 font-normal text-muted-foreground">{(primaryCnae ? 1 : 0) + secondaryCnaes.length}</span></p>{cnaesChanged && <Badge variant="outline">Alterações não salvas</Badge>}</div>
              <div className="hidden xl:block">
              <Table className="min-w-155"><TableHeader><TableRow className="bg-muted/20"><TableHead className="w-40 px-4">CNAE</TableHead><TableHead className="w-28">Tipo</TableHead><TableHead>Descrição</TableHead><TableHead className="w-16 text-right">Ações</TableHead></TableRow></TableHeader><TableBody>
                {primaryCnae && <CnaeTableRow code={primaryCnae} type="Principal" description={cnaeDescriptions[primaryCnae]} />}
                {secondaryCnaes.map((code) => <CnaeTableRow key={code} code={code} type="Secundária" description={cnaeDescriptions[code]} onRemove={canManage && !saving ? () => setSecondaryCnaes((current) => current.filter((item) => item !== code)) : undefined} />)}
                {!primaryCnae && secondaryCnaes.length === 0 && <TableRow><TableCell colSpan={4} className="px-4 py-5 text-muted-foreground">Nenhum CNAE cadastrado.</TableCell></TableRow>}
              </TableBody></Table></div>
              <div className="divide-y xl:hidden">
                {primaryCnae && <CnaeMobileRow code={primaryCnae} type="Principal" description={cnaeDescriptions[primaryCnae]} />}
                {secondaryCnaes.map((code) => <CnaeMobileRow key={code} code={code} type="Secundária" description={cnaeDescriptions[code]} onRemove={canManage && !saving ? () => setSecondaryCnaes((current) => current.filter((item) => item !== code)) : undefined} />)}
                {!primaryCnae && secondaryCnaes.length === 0 && <p className="px-3 py-4 text-sm text-muted-foreground">Nenhum CNAE cadastrado.</p>}
              </div>
            </div>
            <fieldset className="space-y-4" disabled={!canManage || saving}><legend className="sr-only">Editar CNAEs cadastrados da empresa</legend>
              <div className="grid min-w-0 gap-4 md:grid-cols-2"><div className="min-w-0"><p className="mb-1 text-sm font-medium">CNAE principal</p><CnaeAutocomplete id="registered-primary-cnae" value={primaryCnae} formatCode searchOnMount={false} onChange={setPrimaryCnae} onValidityChange={setVerifiedPrimaryCnae} onSelect={(item) => { setPrimaryCnae(item.code); setCnaeDescriptions((current) => ({ ...current, [item.code]: item.description })); }} />{primaryCnae && cnaeDescriptions[primaryCnae] && <p className="mt-1 text-xs text-muted-foreground">{cnaeDescriptions[primaryCnae]}</p>}</div><div className="min-w-0"><p className="mb-1 text-sm font-medium">Adicionar CNAE secundário</p><CnaeAutocomplete id="registered-secondary-cnae" value={cnaeSearch} formatCode onChange={setCnaeSearch} onSelect={(item) => { if (item.code !== primaryCnae && !secondaryCnaes.includes(item.code)) setSecondaryCnaes((current) => [...current, item.code]); setCnaeDescriptions((current) => ({ ...current, [item.code]: item.description })); setCnaeSearch(''); }} /></div></div>
              <Button disabled={saving || !cnaesChanged} onClick={() => void saveCnaes()}>{saving ? <LoaderCircle className="animate-spin" /> : <Save />}Salvar CNAEs cadastrados</Button>
            </fieldset>
          </div>
        </CardContent>
      </Card>}

      {activeSection === 'matching' && <Card className="w-full min-w-0 gap-5 border-0 shadow-sm">
        <CardHeader className="min-w-0"><CardTitle className="wrap-break-word">Perfil declarado para matching</CardTitle><CardDescription className="wrap-break-word">Descrição da empresa com até 150 caracteres, separada dos dados cadastrais legais.</CardDescription></CardHeader>
        <CardContent className="min-w-0"><fieldset className="min-w-0 space-y-4" disabled={!canManage || saving}><legend className="sr-only">Editar perfil de matching</legend>
          <label className="block text-sm font-medium" htmlFor="company-description">Descrição da empresa</label>
          <Textarea id="company-description" value={description} maxLength={150} onChange={(event) => setDescription(event.target.value)} placeholder="Descreva sua atuação e diferenciais" />
          <div className="text-right text-xs text-muted-foreground">{description.length}/150</div>
          <Button disabled={saving || !matchingChanged} onClick={() => void saveMatching()}>{saving ? <LoaderCircle className="animate-spin" /> : <Save />}Salvar perfil de matching</Button>
        </fieldset></CardContent>
      </Card>}

      {activeSection === 'ofertas' && <Card className="w-full min-w-0 gap-5 border-0 shadow-sm">
        <CardHeader className="min-w-0"><CardTitle className="wrap-break-word">Produtos e serviços</CardTitle><CardDescription className="wrap-break-word">Até 50 itens, descrição até 300 caracteres e até 20 palavras-chave de 50 caracteres por item. Salvar substitui o conjunto inteiro.</CardDescription></CardHeader>
        <CardContent className="min-w-0"><fieldset className="min-w-0 space-y-4" disabled={!canManage || saving}><legend className="sr-only">Editar produtos e serviços</legend>
          {offerings.map((item, index) => <div className="min-w-0 space-y-3 rounded-md border p-3 sm:p-4" key={item.id ?? `new-${index}`}>
            <div className="flex items-center justify-between"><h3 className="text-sm font-semibold">Item {index + 1}</h3><Button variant="ghost" size="sm" aria-label={`Remover item ${index + 1}`} onClick={() => removeOffering(index)}><Trash2 />Remover</Button></div>
            <label className="block text-xs font-medium" htmlFor={`offering-description-${index}`}>Descrição ({item.description.length}/300)</label><Input id={`offering-description-${index}`} maxLength={300} value={item.description} onChange={(event) => setOfferings((current) => current.map((row, itemIndex) => itemIndex === index ? { ...row, description: event.target.value } : row))} />
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-medium" htmlFor={`offering-keyword-input-${index}`}>Palavras-chave</label>
                <span id={`offering-keyword-count-${index}`} className="text-xs text-muted-foreground">{item.keywords.length}/20</span>
              </div>
              <ul aria-label={`Palavras-chave do item ${index + 1}`} className="flex min-h-7 flex-wrap gap-2">
                {item.keywords.map((keyword, keywordIndex) => <li key={`${keyword}-${keywordIndex}`}>
                  <div className="inline-flex max-w-full items-center gap-1 rounded-md bg-secondary px-2.5 py-0.5 text-xs font-semibold text-secondary-foreground">
                    <span className="break-words">{keyword}</span>
                    <button type="button" className="ml-1 inline-flex size-6 shrink-0 items-center justify-center rounded-sm hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" aria-label={`Remover palavra-chave ${keyword} do item ${index + 1}`} onClick={() => removeOfferingKeyword(index, keywordIndex)}><X className="size-3.5" aria-hidden="true" /></button>
                  </div>
                </li>)}
                {item.keywords.length === 0 && <li className="text-xs text-muted-foreground">Nenhuma palavra-chave adicionada.</li>}
              </ul>
              <div className="flex min-w-0 gap-2">
                <Input
                  id={`offering-keyword-input-${index}`}
                  value={keywordDrafts[index] ?? ''}
                  maxLength={50}
                  aria-describedby={`offering-keyword-count-${index}`}
                  onChange={(event) => setKeywordDrafts((current) => ({ ...current, [index]: event.target.value }))}
                  onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); addOfferingKeyword(index); } }}
                  placeholder="Digite uma palavra-chave"
                />
                <Button type="button" variant="outline" className="shrink-0" disabled={item.keywords.length >= 20 || !keywordDrafts[index]?.trim()} aria-label={`Adicionar palavra-chave ao item ${index + 1}`} onClick={() => addOfferingKeyword(index)}><Plus /><span className="hidden sm:inline">Adicionar</span></Button>
              </div>
            </div>
          </div>)}
          <div className="flex flex-wrap gap-2"><Button variant="outline" disabled={offerings.length >= 50} onClick={() => setOfferings((current) => [...current, emptyOffering()])}><Plus />Adicionar produto ou serviço</Button>{offerings.length > 0 && <Button variant="outline" onClick={() => { if (window.confirm('Remover todas as ofertas? Esta ação envia items: [] e limpa o conjunto salvo.')) setOfferings([]); }}>Remover todas</Button>}</div>
          {offerings.length === 0 && <p className="rounded-md border border-dashed p-4 text-sm text-muted-foreground">Nenhum produto ou serviço cadastrado. Salvar a lista vazia limpa todas as ofertas atuais.</p>}
          <Button disabled={saving || !offeringsChanged} onClick={() => void saveOfferings()}>{saving ? <LoaderCircle className="animate-spin" /> : <Save />}Salvar ofertas</Button>
        </fieldset></CardContent>
      </Card>}

      {activeSection === 'preferencias' && <Card className="w-full min-w-0 gap-5 border-0 shadow-sm">
        <CardHeader className="min-w-0"><CardTitle className="wrap-break-word">Regiões e modalidades</CardTitle><CardDescription className="wrap-break-word">Escolha os tipos de contratação em que sua empresa tem interesse.</CardDescription></CardHeader>
        <CardContent className="min-w-0"><fieldset className="min-w-0 space-y-5" disabled={!canManage || saving}><legend className="sr-only">Editar regiões e modalidades</legend>
          <div className="grid gap-3 sm:grid-cols-[1fr_1.5fr_auto] sm:items-end">
            <label className="text-sm font-medium">Estado (UF)<NativeSelect className="mt-1 w-full" value={selectedUf} onChange={(event) => { setSelectedUf(event.target.value); setSelectedMunicipality(''); setMunicipalities([]); setMunicipalityError(null); }}><NativeSelectOption value="">Selecione</NativeSelectOption>{BRAZILIAN_STATES.map((uf) => <NativeSelectOption key={uf} value={uf}>{uf} — {stateNames[uf]}</NativeSelectOption>)}</NativeSelect></label>
            <label className="text-sm font-medium">Abrangência: estado inteiro ou município específico<NativeSelect className="mt-1 w-full" value={selectedMunicipality} disabled={!selectedUf || municipalities.length === 0} onChange={(event) => setSelectedMunicipality(event.target.value)}><NativeSelectOption value="">Todo o estado</NativeSelectOption>{municipalities.map((item) => <NativeSelectOption key={item.ibgeCode} value={item.ibgeCode}>{item.name} · {item.ibgeCode}</NativeSelectOption>)}</NativeSelect></label>
            <Button variant="outline" disabled={!selectedUf || regions.length >= 100} onClick={addRegion}><Plus />Adicionar região</Button>
          </div>
          {municipalityError && <p role="alert" className="text-sm text-destructive">{municipalityError}</p>}
          <div className="flex flex-wrap gap-2">{regions.map((region) => { const name = municipalities.find((item) => item.ibgeCode === region.ibgeCode)?.name; return <Badge key={`${region.uf}-${region.ibgeCode ?? 'state'}`} variant="secondary" className="gap-1">{region.ibgeCode ? `${name ?? `Município ${region.ibgeCode}`}/${region.uf}` : `Todo ${stateNames[region.uf] ?? region.uf}`}<button type="button" aria-label={`Remover região ${region.uf}`} onClick={() => setRegions((current) => current.filter((item) => item.uf !== region.uf || item.ibgeCode !== region.ibgeCode))}>×</button></Badge>; })}</div>
          <div className="border-t pt-4"><p className="mb-2 text-sm font-semibold">Modalidades de contratação</p><p className="mb-3 text-xs text-muted-foreground">Marque os tipos de contratação que correspondem aos serviços da sua empresa.</p><div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">{modalities.map(({ code, name }) => <label key={code} className="flex items-center gap-2 rounded-md border px-3 py-2 text-sm"><input type="checkbox" checked={selectedModalities.includes(code)} onChange={(event) => setSelectedModalities((current) => event.target.checked ? [...current, code] : current.filter((value) => value !== code))} /><span>{name}</span></label>)}</div></div>
          <Button disabled={saving || !preferencesChanged} onClick={() => void savePreferences()}>{saving ? <LoaderCircle className="animate-spin" /> : <Save />}Salvar preferências</Button>
          <p className="text-xs text-muted-foreground">Versão do perfil: {data.matching.version} · Última atualização: {updatedAt && new Date(updatedAt).getTime() > 0 ? new Date(updatedAt).toLocaleString('pt-BR') : 'ainda não atualizado'}</p>
        </fieldset></CardContent>
      </Card>}
      {data.access.permissions.includes('MATCHING_SUBMIT') && <Button disabled={saving || !canManage} onClick={() => void saveChanges()}>{saving ? <LoaderCircle className="animate-spin" /> : <Save />}Salvar alterações</Button>}
      </div>
      <aside className="min-w-0 space-y-4 lg:sticky lg:top-5" aria-label="Resumo do perfil empresarial">
        <Card className="w-full min-w-0 gap-4 border-0 shadow-sm"><CardHeader className="min-w-0"><CardTitle className="text-base">Resumo da empresa</CardTitle><CardDescription>Dados do cadastro autenticado</CardDescription></CardHeader><CardContent className="min-w-0 space-y-4"><ReadOnly label="CNPJ" value={formatCnpj(data.profile.cnpj)} /><ReadOnly label="Porte" value={data.profile.companySize} /><ReadOnly label="Plano" value={`${data.profile.subscription.plan ?? 'Sem plano'} · ${data.profile.subscription.status ?? 'sem assinatura'}`} /><ReadOnly label="Papel nesta empresa" value={data.profile.currentUser.memberRole ?? 'Proprietário'} /></CardContent></Card>
        <Card className="w-full min-w-0 gap-4 border-0 shadow-sm"><CardHeader className="min-w-0"><CardTitle className="text-base">Perfil de matching</CardTitle><CardDescription>Informações usadas para recomendar editais</CardDescription></CardHeader><CardContent className="min-w-0 space-y-4"><ReadOnly label="Versão do perfil" value={String(data.matching.version)} /><ReadOnly label="Última atualização" value={updatedAt && new Date(updatedAt).getTime() > 0 ? new Date(updatedAt).toLocaleString('pt-BR') : 'Ainda não atualizado'} /><ReadOnly label="Produtos e serviços" value={String(offerings.length)} /><ReadOnly label="Regiões de interesse" value={String(regions.length)} /></CardContent></Card>
      </aside>
      </div>
    </div>
  </main>;
}

function ReadOnly({ label, value }: { label: string; value: string }) { return <div className="min-w-0"><p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p><p className="mt-1 wrap-break-word text-sm font-medium">{value}</p></div>; }

function CnaeTableRow({ code, type, description, onRemove }: { code: string; type: 'Principal' | 'Secundária'; description?: string; onRemove?: () => void }) {
  const visibleDescription = description?.trim() || 'Descrição indisponível';
  return <TableRow>
    <TableCell className="px-4 font-medium"><div className="flex items-center gap-1"><span>{displayCnaeCode(code)}</span><Button type="button" variant="ghost" size="icon-sm" className="size-7 shrink-0" aria-label={`Copiar código CNAE ${displayCnaeCode(code)}`} onClick={() => void copyCnae(displayCnaeCode(code), 'Código CNAE')}><Copy className="size-3.5" /></Button></div></TableCell>
    <TableCell>{type}</TableCell>
    <TableCell className="min-w-56 whitespace-normal"><div className="flex items-start gap-1"><span className="min-w-0 flex-1 wrap-break-word">{visibleDescription}</span>{description?.trim() && <Button type="button" variant="ghost" size="icon-sm" className="size-7 shrink-0" aria-label={`Copiar descrição do CNAE ${displayCnaeCode(code)}`} onClick={() => void copyCnae(description, 'Descrição')}><Copy className="size-3.5" /></Button>}</div></TableCell>
    <TableCell className="text-right">{onRemove && <Button type="button" variant="ghost" size="icon-sm" className="size-7 text-destructive" aria-label={`Remover CNAE secundário ${displayCnaeCode(code)}`} onClick={onRemove}><Trash2 className="size-3.5" /></Button>}</TableCell>
  </TableRow>;
}

function CnaeMobileRow({ code, type, description, onRemove }: { code: string; type: 'Principal' | 'Secundária'; description?: string; onRemove?: () => void }) {
  const formattedCode = displayCnaeCode(code);
  const visibleDescription = description?.trim() || 'Descrição indisponível';
  return <article className="min-w-0 space-y-2 p-3">
    <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
      <div className="flex min-w-0 flex-wrap items-center gap-x-2">
        <span className="font-medium">{formattedCode}</span>
        <Button type="button" variant="ghost" size="icon-sm" className="size-10 shrink-0 xl:size-7" aria-label={`Copiar código CNAE ${formattedCode}`} onClick={() => void copyCnae(formattedCode, 'Código CNAE')}><Copy className="size-4 xl:size-3.5" /></Button>
        <span className="text-sm text-muted-foreground">{type}</span>
      </div>
      {onRemove && <Button type="button" variant="ghost" size="icon-sm" className="size-10 shrink-0 text-destructive xl:size-7" aria-label={`Remover CNAE secundário ${formattedCode}`} onClick={onRemove}><Trash2 className="size-4 xl:size-3.5" /></Button>}
    </div>
    <div className="flex min-w-0 items-start gap-1">
      <p className="min-w-0 flex-1 wrap-break-word text-sm">{visibleDescription}</p>
      {description?.trim() && <Button type="button" variant="ghost" size="icon-sm" className="size-10 shrink-0 xl:size-7" aria-label={`Copiar descrição do CNAE ${formattedCode}`} onClick={() => void copyCnae(description, 'Descrição')}><Copy className="size-4 xl:size-3.5" /></Button>}
    </div>
  </article>;
}
