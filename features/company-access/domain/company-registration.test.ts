import { describe, expect, it } from 'vitest';
import { isValidCnpj, maskCnpj, normalizeCnpj } from './cnpj';
import { companyRegistrationSchema, formatCnae, inferCompanySize, mapOpenCnpjToRegistration, type OpenCnpjCompany } from './company-registration';

/** Recorte de resposta pública real da OpenCNPJ (Banco do Brasil, dado aberto da Receita Federal). */
const openCnpjSample: OpenCnpjCompany = {
  cnpj: '00000000000191',
  razao_social: 'BANCO DO BRASIL SA',
  nome_fantasia: 'DIRECAO GERAL',
  situacao_cadastral: 'Ativa',
  cnae_principal: '6422100',
  codigo_natureza_juridica: '2038',
  tipo_logradouro: 'QUADRA',
  logradouro: 'SAUN QUADRA 5 BLOCO B TORRE I, II, III',
  numero: 'SN',
  complemento: 'ANDAR T I SL S101 A S1602       T II SL C101 A C1602',
  bairro: 'ASA NORTE',
  cep: '70040912',
  uf: 'DF',
  municipio: 'BRASILIA',
  email: 'SECEX@BB.COM.BR',
  telefones: [{ ddd: '61', numero: '34939002', is_fax: false }, { ddd: '61', numero: '34931040', is_fax: true }],
  porte_empresa: 'Demais',
  opcao_mei: 'N',
};

describe('CNPJ', () => {
  it('valida dígitos verificadores do CNPJ numérico', () => {
    expect(isValidCnpj('00.000.000/0001-91')).toBe(true);
    expect(isValidCnpj('00.000.000/0001-92')).toBe(false);
    expect(isValidCnpj('11.111.111/1111-11')).toBe(false);
    expect(isValidCnpj('123')).toBe(false);
  });

  it('aceita o CNPJ alfanumérico (exemplo oficial da Receita Federal)', () => {
    expect(isValidCnpj('12.ABC.345/01DE-35')).toBe(true);
    expect(isValidCnpj('12.ABC.345/01DE-36')).toBe(false);
    expect(normalizeCnpj('12.abc.345/01de-35')).toBe('12ABC34501DE35');
    expect(maskCnpj('12ABC34501DE35')).toBe('12.ABC.345/01DE-35');
  });
});

describe('pré-preenchimento pela OpenCNPJ', () => {
  it('mapeia a resposta para o DTO de POST /companies, com código IBGE resolvido', () => {
    const result = mapOpenCnpjToRegistration(openCnpjSample, '5300108');
    expect(result.registration).toMatchObject({
      cnpj: '00000000000191',
      legalName: 'BANCO DO BRASIL SA',
      tradeName: 'DIRECAO GERAL',
      primaryCnae: '6422-1/00',
      phone: '6134939002',
      email: 'secex@bb.com.br',
      address: { street: 'QUADRA SAUN QUADRA 5 BLOCO B TORRE I, II, III', number: 'SN', neighborhood: 'ASA NORTE', city: 'Brasilia', state: 'DF', zipCode: '70040912', municipalityCode: '5300108' },
    });
    expect(result.registration.address.complement).toBe('ANDAR T I SL S101 A S1602 T II SL C101 A C1602');
    expect(result.registrationStatus).toBe('Ativa');
  });

  it('aponta campos que a consulta não trouxe para o usuário completar', () => {
    const result = mapOpenCnpjToRegistration({ ...openCnpjSample, telefones: [], email: '' }, null);
    expect(result.missingFields).toEqual(expect.arrayContaining(['Telefone', 'E-mail', 'Código IBGE do município']));
  });

  it('infere o porte quando a base pública permite', () => {
    expect(inferCompanySize({ cnpj: '1', opcao_mei: 'S' })).toBe('MEI');
    expect(inferCompanySize({ cnpj: '1', porte_empresa: 'Micro Empresa' })).toBe('ME');
    expect(inferCompanySize({ cnpj: '1', porte_empresa: 'Empresa de Pequeno Porte' })).toBe('EPP');
    expect(inferCompanySize({ cnpj: '1', codigo_natureza_juridica: '1244' })).toBe('DEMAIS');
    expect(inferCompanySize({ cnpj: '1', porte_empresa: 'Demais' })).toBe('DEMAIS');
    expect(formatCnae('6201501')).toBe('6201-5/01');
  });
});

describe('validação do cadastro', () => {
  it('normaliza máscaras e aceita o formulário revisado', () => {
    const { registration } = mapOpenCnpjToRegistration({ ...openCnpjSample, porte_empresa: 'Micro Empresa' }, '5300108');
    const parsed = companyRegistrationSchema.parse({ ...registration, cnpj: '00.000.000/0001-91', phone: '(61) 3493-9002', address: { ...registration.address, zipCode: '70040-912' } });
    expect(parsed).toMatchObject({ cnpj: '00000000000191', companySize: 'ME', phone: '6134939002', address: { zipCode: '70040912' }, stateRegistration: null });
  });

  it('recusa dados obrigatórios ausentes ou inválidos', () => {
    const result = companyRegistrationSchema.safeParse({ ...mapOpenCnpjToRegistration(openCnpjSample, null).registration, cnpj: '00000000000192', companySize: '' });
    expect(result.success).toBe(false);
    const paths = result.error?.issues.map((issue) => issue.path.join('.'));
    expect(paths).toEqual(expect.arrayContaining(['cnpj', 'companySize', 'address.municipalityCode']));
  });

  it('recusa código IBGE com prefixo incompatível com a UF', () => {
    const registration = mapOpenCnpjToRegistration(openCnpjSample, '5300108').registration;
    const result = companyRegistrationSchema.safeParse({ ...registration, address: { ...registration.address, state: 'CE' } });
    expect(result.success).toBe(false);
    expect(result.error?.issues.some((issue) => issue.path.join('.') === 'address.municipalityCode')).toBe(true);
  });

  it('normaliza CNAEs secundários e recusa duplicados ou repetição do principal', () => {
    const registration = mapOpenCnpjToRegistration(openCnpjSample, '5300108').registration;
    const valid = companyRegistrationSchema.parse({ ...registration, secondaryCnaes: ['6201-5/01'] });
    expect(valid.primaryCnae).toBe('6422100');
    expect(valid.secondaryCnaes).toEqual(['6201501']);
    expect(companyRegistrationSchema.safeParse({ ...registration, secondaryCnaes: ['6201501', '6201-5/01'] }).success).toBe(false);
    expect(companyRegistrationSchema.safeParse({ ...registration, secondaryCnaes: ['6422100'] }).success).toBe(false);
  });
});
