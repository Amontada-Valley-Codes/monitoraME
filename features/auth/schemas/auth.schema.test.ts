import { describe, expect, it } from 'vitest';
import { validAuthFields } from './auth.schema';

const complete = { name: 'Clarisse Montenegro', cpf: '529.982.247-25', email: 'pessoa@exemplo.com', senha: 'Senha@123', confirmarSenha: 'Senha@123' };

describe('confirmação visual dos campos do cadastro', () => {
  it('confirma cada campo preenchido pelas mesmas regras do envio', () => {
    expect(validAuthFields(complete)).toEqual({ name: true, cpf: true, email: true, senha: true, confirmarSenha: true });
  });

  it('não confirma campos vazios ou inválidos', () => {
    expect(validAuthFields({})).toEqual({ name: false, cpf: false, email: false, senha: false, confirmarSenha: false });
    expect(validAuthFields({ ...complete, cpf: '111.111.111-11', email: 'pessoa@', senha: 'semregras' })).toMatchObject({ cpf: false, email: false, senha: false });
  });

  it('só confirma a repetição da senha quando ela é válida e igual', () => {
    expect(validAuthFields({ ...complete, confirmarSenha: 'Senha@124' }).confirmarSenha).toBe(false);
    expect(validAuthFields({ ...complete, senha: 'curta', confirmarSenha: 'curta' }).confirmarSenha).toBe(false);
  });
});
