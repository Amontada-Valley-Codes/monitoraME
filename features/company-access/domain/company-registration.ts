import { z } from 'zod';
import { isValidCnpj, normalizeCnpj } from './cnpj';
import { IBGE_UF_PREFIXES } from './ibge';

/** Porte conforme o DTO vigente de POST /companies. */
export type RegistrationCompanySize = 'MEI' | 'ME' | 'EPP' | 'DEMAIS';

export const companySizeOptions: { value: RegistrationCompanySize; label: string }[] = [
  { value: 'MEI', label: 'Microempreendedor individual — MEI' },
  { value: 'ME', label: 'Microempresa — ME' },
  { value: 'EPP', label: 'Empresa de pequeno porte — EPP' },
  { value: 'DEMAIS', label: 'Demais portes' },
];

export type AccessRequestPath = 'mei' | 'me' | 'eep' | 'gov';

/** Rota de envio do cartão CNPJ por porte. */
const accessRequestPaths: Record<RegistrationCompanySize, AccessRequestPath> = { MEI: 'mei', ME: 'me', EPP: 'eep', DEMAIS: 'gov' };
export const accessRequestPath = (size: RegistrationCompanySize): AccessRequestPath => accessRequestPaths[size];

/** Nome do campo multipart esperado pelo backend em POST /companies/me/access-requests/{porte}. */
export const documentFieldByPath: Record<AccessRequestPath, string> = {
  mei: 'ccmei',
  me: 'simplifiedBoardCertificate',
  eep: 'legalEntityCivilRegistryCertificate',
  gov: 'cnpjRegistrationCertificate',
};

const digits = (value: string) => value.replace(/\D/g, '');
const optional = z.string().trim().transform((value) => value || null).nullable().optional();

export const companyRegistrationSchema = z.object({
  cnpj: z.string().transform(normalizeCnpj).refine(isValidCnpj, 'CNPJ inválido. Confira os dígitos verificadores.'),
  legalName: z.string().trim().min(3, 'Informe a razão social.').max(150, 'Use no máximo 150 caracteres.'),
  tradeName: optional,
  companySize: z.enum(['MEI', 'ME', 'EPP', 'DEMAIS'], { error: 'Selecione o porte da empresa.' }),
  primaryCnae: z.string().trim().transform(digits).refine((value) => value.length === 7, 'Informe o CNAE principal com 7 dígitos.'),
  secondaryCnaes: z.array(z.string().transform(digits).refine((value) => value.length === 7, 'CNAE secundário deve ter 7 dígitos.')).max(99, 'Use no máximo 99 CNAEs secundários.').default([]),
  phone: z.string().transform(digits).refine((value) => value.length === 10 || value.length === 11, 'Informe telefone com DDD.'),
  email: z.string().trim().toLowerCase().email('Informe um e-mail válido.'),
  stateRegistration: optional,
  municipalRegistration: optional,
  address: z.object({
    street: z.string().trim().min(2, 'Informe o logradouro.'),
    number: z.string().trim().min(1, 'Informe o número (use SN se não houver).'),
    complement: optional,
    neighborhood: z.string().trim().min(2, 'Informe o bairro.'),
    city: z.string().trim().min(2, 'Informe o município.'),
    state: z.string().trim().toUpperCase().regex(/^[A-Z]{2}$/, 'Use a sigla da UF.'),
    zipCode: z.string().transform(digits).refine((value) => value.length === 8, 'Informe o CEP com 8 dígitos.'),
    municipalityCode: z.string().transform(digits).refine((value) => value.length === 7, 'Código IBGE do município com 7 dígitos.'),
  }),
}).superRefine((company, context) => {
  const secondary = company.secondaryCnaes ?? [];
  if (new Set(secondary).size !== secondary.length || secondary.includes(company.primaryCnae)) context.addIssue({ code: 'custom', path: ['secondaryCnaes'], message: 'Remova CNAEs repetidos ou iguais ao principal.' });
  const prefix = IBGE_UF_PREFIXES[company.address.state as keyof typeof IBGE_UF_PREFIXES];
  if (prefix && !company.address.municipalityCode.startsWith(prefix)) context.addIssue({ code: 'custom', path: ['address', 'municipalityCode'], message: 'O código IBGE informado não pertence à UF selecionada.' });
});

export type CompanyRegistrationInput = z.input<typeof companyRegistrationSchema>;
export type CreateCompanyDto = z.output<typeof companyRegistrationSchema>;

export const emptyRegistration = (cnpj = ''): CompanyRegistrationInput => ({
  cnpj,
  legalName: '',
  tradeName: '',
  companySize: '' as RegistrationCompanySize,
  primaryCnae: '',
  secondaryCnaes: [],
  phone: '',
  email: '',
  stateRegistration: '',
  municipalRegistration: '',
  address: { street: '', number: '', complement: '', neighborhood: '', city: '', state: '', zipCode: '', municipalityCode: '' },
});

/** Resposta pública da OpenCNPJ (somente os campos usados no pré-preenchimento). */
export type OpenCnpjCompany = {
  cnpj: string;
  razao_social?: string;
  nome_fantasia?: string;
  situacao_cadastral?: string;
  cnae_principal?: string;
  codigo_natureza_juridica?: string;
  porte_empresa?: string;
  opcao_mei?: string;
  tipo_logradouro?: string;
  logradouro?: string;
  numero?: string;
  complemento?: string;
  bairro?: string;
  cep?: string;
  uf?: string;
  municipio?: string;
  email?: string;
  telefones?: { ddd?: string; numero?: string; is_fax?: boolean }[];
  lgpd_anonimizado?: boolean;
};

export type CnpjLookupResult = {
  registration: CompanyRegistrationInput;
  registrationStatus: string | null;
  anonymized: boolean;
  missingFields: string[];
};

const clean = (value?: string | null) => (value ?? '').replace(/\s+/g, ' ').trim();
const titleCase = (value: string) => value.toLowerCase().replace(/(^|\s|-)(\p{L})/gu, (_, sep: string, char: string) => sep + char.toUpperCase());

export function formatCnae(value: string) {
  const code = digits(value);
  return code.length === 7 ? `${code.slice(0, 4)}-${code.slice(4, 5)}/${code.slice(5)}` : value;
}

export function inferCompanySize(company: OpenCnpjCompany): RegistrationCompanySize | '' {
  if (company.opcao_mei?.toUpperCase() === 'S') return 'MEI';
  if (company.codigo_natureza_juridica?.startsWith('1')) return 'DEMAIS';
  const size = clean(company.porte_empresa).normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();
  if (size.includes('MICRO')) return 'ME';
  if (size.includes('PEQUENO')) return 'EPP';
  if (size.includes('DEMAIS')) return 'DEMAIS';
  return '';
}

/** Converte a resposta da OpenCNPJ no formulário. O usuário revisa e completa antes de enviar. */
export function mapOpenCnpjToRegistration(company: OpenCnpjCompany, municipalityCode: string | null): CnpjLookupResult {
  const phone = company.telefones?.find((item) => !item.is_fax && item.ddd && item.numero);
  const registration: CompanyRegistrationInput = {
    ...emptyRegistration(normalizeCnpj(company.cnpj)),
    legalName: clean(company.razao_social),
    tradeName: clean(company.nome_fantasia),
    companySize: inferCompanySize(company) as RegistrationCompanySize,
    primaryCnae: company.cnae_principal ? formatCnae(company.cnae_principal) : '',
    phone: phone ? digits(`${phone.ddd}${phone.numero}`) : '',
    email: clean(company.email).toLowerCase(),
    address: {
      street: clean([company.tipo_logradouro, company.logradouro].filter(Boolean).join(' ')),
      number: clean(company.numero),
      complement: clean(company.complemento),
      neighborhood: clean(company.bairro),
      city: titleCase(clean(company.municipio)),
      state: clean(company.uf).toUpperCase(),
      zipCode: digits(company.cep ?? ''),
      municipalityCode: municipalityCode ?? '',
    },
  };
  const required: [string, string][] = [
    ['Razão social', registration.legalName], ['Porte', registration.companySize], ['CNAE principal', registration.primaryCnae],
    ['Telefone', registration.phone], ['E-mail', registration.email], ['Logradouro', registration.address.street],
    ['CEP', registration.address.zipCode], ['Código IBGE do município', registration.address.municipalityCode],
  ];
  return {
    registration,
    registrationStatus: clean(company.situacao_cadastral) || null,
    anonymized: company.lgpd_anonimizado === true,
    missingFields: required.filter(([, value]) => !value).map(([label]) => label),
  };
}
