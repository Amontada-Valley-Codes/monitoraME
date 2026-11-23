'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Building2, Check, LoaderCircle, Plus, Save, Trash2 } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { CnaeAutocomplete } from '@/features/company-access/components/cnae-autocomplete';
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

type Loaded = { profile: CompanyProfileDto; matching: MatchingProfileDto; offerings: Offering[]; preferences: PreferencesDto; access: OpportunityAccessDto };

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
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [description, setDescription] = useState('');
  const [primaryCnae, setPrimaryCnae] = useState('');
  const [verifiedPrimaryCnae, setVerifiedPrimaryCnae] = useState<string | null>(null);
  const [secondaryCnaes, setSecondaryCnaes] = useState<string[]>([]);
  const [cnaeSearch, setCnaeSearch] = useState('');
  const [offerings, setOfferings] = useState<Offering[]>([]);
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
  };

  if (loading) return <main className="mx-auto max-w-6xl space-y-5 p-4 sm:p-8"><AnalyticsReturnButton returnTo={returnTo} /><Skeleton className="h-10 w-80" /><Skeleton className="h-44 w-full" /><Skeleton className="h-72 w-full" /></main>;
  if (!data) return <main className="mx-auto max-w-3xl space-y-4 p-4 py-10 sm:p-8"><AnalyticsReturnButton returnTo={returnTo} /><Alert variant="destructive"><AlertTitle>Não foi possível carregar o perfil</AlertTitle><AlertDescription>{error}</AlertDescription></Alert><Button variant="outline" onClick={() => void load()}>Tentar novamente</Button><p className="text-sm text-muted-foreground">Se sua conta ainda não estiver vinculada a uma empresa, inicie o cadastro em <a className="text-primary underline" href="/request-access/company">Cadastrar empresa</a>.</p></main>;

  return <main className="min-h-[calc(100dvh-var(--header-height))] bg-muted/20 px-4 py-6 sm:px-7 lg:px-10">
    <div className="mx-auto max-w-6xl space-y-5">
      <AnalyticsReturnButton returnTo={returnTo} />
      <header className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-wider text-primary">Empresa autenticada</p><h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Perfil e matching</h1><p className="mt-1 text-sm text-muted-foreground">Dados legais e informações declaradas para encontrar oportunidades ficam em seções separadas.</p></div><Badge variant="outline">Versão {data.matching.version}</Badge></header>
      {error && <Alert variant="destructive"><AlertTitle>Não foi possível concluir</AlertTitle><AlertDescription>{error}</AlertDescription></Alert>}
      {notice && <Alert><Check className="size-4" /><AlertTitle>{notice}</AlertTitle></Alert>}
      {!canManage && <Alert><AlertTitle>Perfil em modo de consulta</AlertTitle><AlertDescription>Sua função pode consultar esses dados, mas não pode editá-los. Proprietários e gerentes podem salvar alterações.</AlertDescription></Alert>}

      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2"><Building2 className="size-5 text-primary" />Dados cadastrais legais</CardTitle><CardDescription>Informações retornadas pela empresa autenticada. Para novo vínculo, use o fluxo de cadastro empresarial.</CardDescription></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <ReadOnly label="Razão social" value={data.profile.legalName} /><ReadOnly label="Nome fantasia" value={data.profile.tradeName || '—'} /><ReadOnly label="CNPJ" value={data.profile.cnpj} /><ReadOnly label="Porte" value={data.profile.companySize} />
          <ReadOnly label="CNAE principal" value={data.profile.primaryCnae ? `${data.profile.primaryCnae.code} — ${data.profile.primaryCnae.description}` : '—'} />
          <ReadOnly label="CNAEs secundários" value={data.profile.secondaryCnaes.map((item) => item.code).join(', ') || 'Nenhum'} />
          <ReadOnly label="Papel nesta empresa" value={data.profile.currentUser.memberRole ?? 'Proprietário'} /><ReadOnly label="Plano" value={`${data.profile.subscription.plan ?? 'Sem plano'} · ${data.profile.subscription.status ?? 'sem assinatura'}`} />
          <p className="text-xs text-muted-foreground sm:col-span-2 lg:col-span-4">O backend não oferece atualmente campos de PATCH para razão social, nome fantasia, endereço ou contatos; esses dados aparecem somente quando devolvidos pelo contrato de perfil.</p>
          <div className="space-y-4 border-t pt-4 sm:col-span-2 lg:col-span-4">
            <div><h3 className="text-sm font-semibold">CNAEs cadastrados</h3><p className="mt-1 text-xs text-muted-foreground">Os CNAEs pertencem aos dados cadastrais da empresa e também são usados pelo matching.</p></div>
            <fieldset className="space-y-4" disabled={!canManage || saving}><legend className="sr-only">Editar CNAEs cadastrados da empresa</legend>
              <div className="grid gap-4 md:grid-cols-2"><div><p className="mb-1 text-sm font-medium">CNAE principal</p><CnaeAutocomplete id="registered-primary-cnae" value={primaryCnae} onChange={setPrimaryCnae} onValidityChange={setVerifiedPrimaryCnae} onSelect={(item) => setPrimaryCnae(item.code)} /></div><div><p className="mb-1 text-sm font-medium">Adicionar CNAE secundário</p><CnaeAutocomplete id="registered-secondary-cnae" value={cnaeSearch} onChange={setCnaeSearch} onSelect={(item) => { if (item.code !== primaryCnae && !secondaryCnaes.includes(item.code)) setSecondaryCnaes((current) => [...current, item.code]); setCnaeSearch(''); }} /></div></div>
              <div className="flex flex-wrap gap-2">{secondaryCnaes.map((code) => <Badge key={code} variant="secondary" className="gap-1">{code}<button type="button" aria-label={`Remover CNAE ${code}`} onClick={() => setSecondaryCnaes((current) => current.filter((item) => item !== code))}>×</button></Badge>)}</div>
              <Button disabled={saving || !cnaesChanged} onClick={() => void saveCnaes()}>{saving ? <LoaderCircle className="animate-spin" /> : <Save />}Salvar CNAEs cadastrados</Button>
            </fieldset>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Perfil declarado para matching</CardTitle><CardDescription>Descrição da empresa com até 150 caracteres, separada dos dados cadastrais legais.</CardDescription></CardHeader>
        <CardContent><fieldset className="space-y-4" disabled={!canManage || saving}><legend className="sr-only">Editar perfil de matching</legend>
          <label className="block text-sm font-medium" htmlFor="company-description">Descrição da empresa</label>
          <Textarea id="company-description" value={description} maxLength={150} onChange={(event) => setDescription(event.target.value)} placeholder="Descreva sua atuação e diferenciais" />
          <div className="text-right text-xs text-muted-foreground">{description.length}/150</div>
          <Button disabled={saving || !matchingChanged} onClick={() => void saveMatching()}>{saving ? <LoaderCircle className="animate-spin" /> : <Save />}Salvar perfil de matching</Button>
        </fieldset></CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Produtos e serviços</CardTitle><CardDescription>Até 50 itens, descrição até 300 caracteres e até 20 palavras-chave de 50 caracteres por item. Salvar substitui o conjunto inteiro.</CardDescription></CardHeader>
        <CardContent><fieldset className="space-y-4" disabled={!canManage || saving}><legend className="sr-only">Editar produtos e serviços</legend>
          {offerings.map((item, index) => <div className="space-y-3 rounded-xl border p-4" key={item.id ?? `new-${index}`}>
            <div className="flex items-center justify-between"><h3 className="text-sm font-semibold">Item {index + 1}</h3><Button variant="ghost" size="sm" aria-label={`Remover item ${index + 1}`} onClick={() => removeOffering(index)}><Trash2 />Remover</Button></div>
            <label className="block text-xs font-medium" htmlFor={`offering-description-${index}`}>Descrição ({item.description.length}/300)</label><Input id={`offering-description-${index}`} maxLength={300} value={item.description} onChange={(event) => setOfferings((current) => current.map((row, itemIndex) => itemIndex === index ? { ...row, description: event.target.value } : row))} />
            <label className="block text-xs font-medium" htmlFor={`offering-keywords-${index}`}>Palavras-chave, uma por linha ({item.keywords.length}/20)</label><Textarea id={`offering-keywords-${index}`} value={item.keywords.join('\n')} onChange={(event) => setOfferings((current) => current.map((row, itemIndex) => itemIndex === index ? { ...row, keywords: event.target.value.split('\n').slice(0, 21) } : row))} placeholder="Ex.: manutenção de computadores" />
          </div>)}
          <div className="flex flex-wrap gap-2"><Button variant="outline" disabled={offerings.length >= 50} onClick={() => setOfferings((current) => [...current, emptyOffering()])}><Plus />Adicionar produto ou serviço</Button>{offerings.length > 0 && <Button variant="outline" onClick={() => { if (window.confirm('Remover todas as ofertas? Esta ação envia items: [] e limpa o conjunto salvo.')) setOfferings([]); }}>Remover todas</Button>}</div>
          {offerings.length === 0 && <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">Nenhum produto ou serviço cadastrado. Salvar a lista vazia limpa todas as ofertas atuais.</p>}
          <Button disabled={saving || !offeringsChanged} onClick={() => void saveOfferings()}>{saving ? <LoaderCircle className="animate-spin" /> : <Save />}Salvar ofertas</Button>
        </fieldset></CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Regiões e modalidades</CardTitle><CardDescription>Escolha os tipos de contratação em que sua empresa tem interesse.</CardDescription></CardHeader>
        <CardContent><fieldset className="space-y-5" disabled={!canManage || saving}><legend className="sr-only">Editar regiões e modalidades</legend>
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
      </Card>
      {data.access.permissions.includes('MATCHING_SUBMIT') && <Button disabled={saving || !canManage} onClick={() => void saveChanges()}>{saving ? <LoaderCircle className="animate-spin" /> : <Save />}Salvar alterações</Button>}
    </div>
  </main>;
}

function ReadOnly({ label, value }: { label: string; value: string }) { return <div className="min-w-0"><p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p><p className="mt-1 wrap-break-word text-sm font-medium">{value}</p></div>; }
