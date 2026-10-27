import { describe, expect, it } from 'vitest';
import { validateFileConstraints, validateFileSignature } from './validation';

const fileOf = (bytes: number[], type: string, name = 'cartao-cnpj') => new File([new Uint8Array(bytes)], name, { type });

describe('envio seguro do cartão CNPJ', () => {
  it('aceita PDF, PNG e JPEG com conteúdo correspondente', async () => {
    await expect(validateFileSignature(fileOf([0x25, 0x50, 0x44, 0x46, 0x2d], 'application/pdf'))).resolves.toEqual({ valid: true });
    await expect(validateFileSignature(fileOf([0x89, 0x50, 0x4e, 0x47, 0x0d], 'image/png'))).resolves.toEqual({ valid: true });
    await expect(validateFileSignature(fileOf([0xff, 0xd8, 0xff, 0xe0], 'image/jpeg'))).resolves.toEqual({ valid: true });
  });

  it('recusa arquivo renomeado com conteúdo de outro formato', async () => {
    const disguised = fileOf([0x4d, 0x5a, 0x90, 0x00], 'application/pdf', 'cartao.pdf');
    await expect(validateFileSignature(disguised)).resolves.toMatchObject({ valid: false });
  });

  it('recusa formatos não permitidos e arquivos acima de 5 MB', () => {
    expect(validateFileConstraints(fileOf([0x00], 'text/html'))).toMatchObject({ valid: false });
    const large = new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'grande.pdf', { type: 'application/pdf' });
    expect(validateFileConstraints(large)).toMatchObject({ valid: false });
  });
});
