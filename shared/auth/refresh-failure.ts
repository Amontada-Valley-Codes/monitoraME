import axios from 'axios';

/**
 * Só uma recusa do backend (4xx) invalida a sessão. Sem resposta ou com erro 5xx, o backend está
 * indisponível: os cookies devem ser mantidos para a renovação funcionar quando ele voltar.
 */
export const isSessionRejected = (error: unknown) =>
  axios.isAxiosError(error) && error.response !== undefined && error.response.status < 500;
