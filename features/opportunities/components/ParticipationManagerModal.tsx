'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { LockKeyhole } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { participationAdapter } from '../services/participation-adapter';
import { OpportunityDemo, COMPANY_DEMO_NORDESTE } from '../data/demo-participation';
import { LoadingState, ErrorState, EmptyState } from '@/shared/components/states';
import type { DemoScenario } from '../notification-repository';

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  nao_selecionado: { label: 'Não Selecionado', color: 'bg-gray-100 text-gray-700' },
  interesse: { label: 'Interesse', color: 'bg-blue-50 text-blue-700' },
  preparando_proposta: { label: 'Preparando Proposta', color: 'bg-amber-50 text-amber-700' },
  proposta_enviada: { label: 'Proposta Enviada', color: 'bg-purple-50 text-purple-700' },
  aguardando_resultado: { label: 'Aguardando Resultado', color: 'bg-indigo-50 text-indigo-700' },
  vencedor: { label: 'Vencedor', color: 'bg-green-50 text-green-700' },
  nao_vencedor: { label: 'Não Vencedor', color: 'bg-red-50 text-red-700' },
  cancelado: { label: 'Cancelado', color: 'bg-gray-100 text-gray-500' },
  deserto: { label: 'Deserto', color: 'bg-orange-50 text-orange-700' },
  nao_confirmado: { label: 'Não Confirmado', color: 'bg-yellow-50 text-yellow-800' },
};

export function ParticipationManagerModal({ scenario = 'success' }: { scenario?: DemoScenario }) {
  const [opportunities, setOpportunities] = useState<OpportunityDemo[]>([]);
  const [selectedOp, setSelectedOp] = useState<OpportunityDemo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [pendingChange, setPendingChange] = useState<{ itemId?: string; loteId?: string; status: any } | null>(null);

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        const data = await participationAdapter.getOpportunities();
        setOpportunities(data);
        if (data.length > 0) setSelectedOp(data[0]);
      } catch (err) {
        setError('Erro ao carregar oportunidades.');
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  // Tratamento dos cenários de demonstração com o mesmo padrão visual
  if (scenario === 'loading') return <div className="p-12"><LoadingState label="Carregando dados de participação..." /></div>;
  if (scenario === 'error') return <div className="p-12"><ErrorState onRetry={() => {}} /></div>;
  if (scenario === 'empty') return <div className="p-12"><EmptyState title="Nenhuma participação registada" description="Não existem registos de participação para exibir neste cenário." /></div>;
  if (scenario === 'blocked') return (
    <div className="p-6">
      <Card className="items-center p-10 text-center space-y-3 shadow-sm border">
        <LockKeyhole className="size-8 text-muted-foreground mx-auto" />
        <h2 className="font-semibold text-foreground">Gestão de Participação bloqueada neste cenário</h2>
        <p className="text-sm text-muted-foreground">Ative um plano compatível para gerir a participação nas oportunidades.</p>
        <Button asChild variant="outline">
          <Link href="/analitico/planos">Conhecer planos</Link>
        </Button>
      </Card>
    </div>
  );

  const getAggregatedProgress = (op: OpportunityDemo) => {
    let total = 0;
    let disputados = 0;
    let vencidos = 0;
    let semResultado = 0;

    if (op.tipoJulgamento === 'global') {
      total = 1;
      const st = op.statusGlobalParticipacao;
      if (st && st !== 'nao_selecionado') disputados++;
      if (st === 'vencedor') vencidos++;
      if (['interesse', 'preparando_proposta', 'proposta_enviada', 'aguardando_resultado'].includes(st || '')) semResultado++;
    } else if (op.lotes) {
      op.lotes.forEach(lote => {
        lote.itens.forEach(item => {
          total++;
          if (item.statusParticipacao !== 'nao_selecionado') disputados++;
          if (item.statusParticipacao === 'vencedor') vencidos++;
          if (['proposta_enviada', 'aguardando_resultado'].includes(item.statusParticipacao)) semResultado++;
        });
      });
    } else if (op.itens) {
      op.itens.forEach(item => {
        total++;
        if (item.statusParticipacao !== 'nao_selecionado') disputados++;
        if (item.statusParticipacao === 'vencedor') vencidos++;
        if (['proposta_enviada', 'aguardando_resultado'].includes(item.statusParticipacao)) semResultado++;
      });
    }

    return { total, disputados, vencidos, semResultado };
  };

  const handleUpdateItemStatus = async (itemId: string, newStatus: any, loteId?: string) => {
    if (!selectedOp) return;
    setPendingChange({ itemId, loteId, status: newStatus });
  };

  const confirmManualChange = async () => {
    if (!selectedOp || !pendingChange) return;

    try {
      const { itemId, loteId, status } = pendingChange;

      if (selectedOp.tipoJulgamento === 'lote' && loteId && selectedOp.lotes) {
        const updatedLotes = selectedOp.lotes.map(lote => {
          if (lote.id === loteId) {
            const updatedItens = lote.itens.map(item => 
              item.id === itemId ? { ...item, statusParticipacao: status, origem: 'manual' as const } : item
            );
            return { ...lote, itens: updatedItens };
          }
          return lote;
        });
        await participationAdapter.updateParticipation(selectedOp.id, { lotes: updatedLotes });
      } else if (selectedOp.tipoJulgamento === 'item' && selectedOp.itens) {
        const updatedItens = selectedOp.itens.map(item =>
          item.id === itemId ? { ...item, statusParticipacao: status, origem: 'manual' as const } : item
        );
        await participationAdapter.updateParticipation(selectedOp.id, { itens: updatedItens });
      }

      const updatedList = await participationAdapter.getOpportunities();
      setOpportunities(updatedList);
      setSelectedOp(updatedList.find(o => o.id === selectedOp.id) || null);
      setSuccessMsg('Participação atualizada e confirmada manualmente com sucesso!');
      setPendingChange(null);
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err: any) {
      setError(err.message);
      setPendingChange(null);
    }
  };

  const handleGlobalStatusChange = async (newStatus: any) => {
    if (!selectedOp) return;
    try {
      await participationAdapter.updateParticipation(selectedOp.id, {
        statusGlobalParticipacao: newStatus
      });
      const updated = await participationAdapter.getOpportunities();
      setOpportunities(updated);
      setSelectedOp(updated.find(o => o.id === selectedOp.id) || null);
      setSuccessMsg('Estado global atualizado com sucesso!');
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err: any) {
      setError(err.message);
    }
  };

  if (loading) return <div className="p-6 text-sm text-muted-foreground">A carregar dados demonstrativos...</div>;

  const progress = selectedOp ? getAggregatedProgress(selectedOp) : { total: 0, disputados: 0, vencidos: 0, semResultado: 0 };

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6 bg-white rounded-lg shadow-sm border border-gray-100">
      <div className="border-b pb-4 flex justify-between items-start">
        <div>
          <h2 className="text-xl font-bold text-gray-900">{COMPANY_DEMO_NORDESTE.razaoSocial}</h2>
          <p className="text-sm text-gray-500">CNPJ: {COMPANY_DEMO_NORDESTE.cnpj} | {COMPANY_DEMO_NORDESTE.porte}</p>
        </div>
        <div className="text-right">
          <span className="inline-block px-3 py-1 bg-green-50 text-green-700 text-xs font-semibold rounded-full border border-green-200">
            {COMPANY_DEMO_NORDESTE.situacao}
          </span>
          <p className="text-xs text-gray-400 mt-1">Plano: {COMPANY_DEMO_NORDESTE.planoDemonstrado}</p>
        </div>
      </div>

      {error && <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded">{error}</div>}
      {successMsg && <div className="p-3 bg-green-50 border border-green-200 text-green-700 text-sm rounded">{successMsg}</div>}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="space-y-3 md:col-span-1 border-r pr-4">
          <h3 className="font-semibold text-gray-700 text-sm">Oportunidades Ativas ({opportunities.length})</h3>
          <div className="space-y-2">
            {opportunities.map((op) => (
              <button
                key={op.id}
                onClick={() => { setSelectedOp(op); setError(null); }}
                className={`w-full text-left p-3 rounded-lg border transition-all ${
                  selectedOp?.id === op.id ? 'border-primary bg-primary/5 shadow-sm' : 'border-gray-200 hover:bg-gray-50'
                }`}
              >
                <div className="text-xs font-medium text-gray-500 uppercase">{op.modalidade} - {op.tipoJulgamento}</div>
                <div className="font-semibold text-sm text-gray-800 truncate">{op.titulo}</div>
                <div className="text-xs text-gray-400 mt-1">{op.orgao}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="md:col-span-2 space-y-4">
          {selectedOp ? (
            <div className="space-y-4">
              <div className="bg-gray-50 p-4 rounded-lg border border-gray-200 flex justify-between items-center">
                <div>
                  <span className="text-xs font-bold text-primary uppercase">Julgamento: {selectedOp.tipoJulgamento}</span>
                  <h3 className="text-lg font-bold text-gray-900">{selectedOp.titulo}</h3>
                  <p className="text-sm text-gray-600">{selectedOp.orgao}</p>
                </div>
                <div className="text-right text-xs bg-white p-3 rounded border shadow-xs space-y-1">
                  <div className="font-semibold text-gray-700">Progresso Agregado:</div>
                  <div>Disputados: <span className="font-bold text-blue-600">{progress.disputados}/{progress.total}</span></div>
                  <div>Vencidos: <span className="font-bold text-green-600">{progress.vencidos}</span></div>
                  <div>Sem Resultado: <span className="font-bold text-amber-600">{progress.semResultado}</span></div>
                </div>
              </div>

              {selectedOp.tipoJulgamento === 'global' && (
                <div className="space-y-3 p-4 border rounded-lg bg-white">
                  <label className="block text-sm font-medium text-gray-700">Estado da Participação Global</label>
                  <select
                    value={selectedOp.statusGlobalParticipacao || 'nao_selecionado'}
                    onChange={(e) => handleGlobalStatusChange(e.target.value)}
                    className="w-full p-2 border border-gray-300 rounded-md text-sm"
                  >
                    {Object.entries(STATUS_LABELS).map(([key, val]) => (
                      <option key={key} value={key}>{val.label}</option>
                    ))}
                  </select>
                  <p className="text-xs text-gray-500">* Julgamento global bloqueia seleção parcial de itens.</p>
                </div>
              )}

              {selectedOp.tipoJulgamento === 'lote' && selectedOp.lotes && (
                <div className="space-y-4">
                  {selectedOp.lotes.map(lote => (
                    <div key={lote.id} className="border rounded-lg p-4 bg-white space-y-3">
                      <h4 className="font-bold text-sm text-gray-800">{lote.nome}</h4>
                      <div className="space-y-2">
                        {lote.itens.map(item => (
                          <div key={item.id} className="flex items-center justify-between p-2 bg-gray-50 rounded border text-sm">
                            <div>
                              <p className="font-medium text-gray-800">{item.descricao}</p>
                              <div className="flex items-center gap-2 mt-1">
                                <span className={`text-[10px] px-2 py-0.5 rounded uppercase font-bold ${item.origem === 'pncp' ? 'bg-blue-100 text-blue-800' : 'bg-purple-100 text-purple-800'}`}>
                                  Origem: {item.origem}
                                </span>
                                {item.resultadoOficial && (
                                  <span className="text-[10px] bg-green-100 text-green-800 px-2 py-0.5 rounded font-bold">
                                    Resultado Oficial: {item.resultadoOficial}
                                  </span>
                                )}
                              </div>
                            </div>
                            <select
                              value={item.statusParticipacao}
                              onChange={(e) => handleUpdateItemStatus(item.id, e.target.value, lote.id)}
                              className="p-1 border border-gray-300 rounded text-xs"
                            >
                              {Object.entries(STATUS_LABELS).map(([key, val]) => (
                                <option key={key} value={key}>{val.label}</option>
                              ))}
                            </select>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {selectedOp.tipoJulgamento === 'item' && selectedOp.itens && (
                <div className="border rounded-lg p-4 bg-white space-y-3">
                  <h4 className="font-bold text-sm text-gray-800">Itens da Oportunidade</h4>
                  <div className="space-y-2">
                    {selectedOp.itens.map(item => (
                      <div key={item.id} className="flex items-center justify-between p-2 bg-gray-50 rounded border text-sm">
                        <div>
                          <p className="font-medium text-gray-800">{item.descricao}</p>
                          <div className="flex items-center gap-2 mt-1">
                            <span className={`text-[10px] px-2 py-0.5 rounded uppercase font-bold ${item.origem === 'pncp' ? 'bg-blue-100 text-blue-800' : 'bg-purple-100 text-purple-800'}`}>
                              Origem: {item.origem}
                            </span>
                          </div>
                        </div>
                        <select
                          value={item.statusParticipacao}
                          onChange={(e) => handleUpdateItemStatus(item.id, e.target.value)}
                          className="p-1 border border-gray-300 rounded text-xs"
                        >
                          {Object.entries(STATUS_LABELS).map(([key, val]) => (
                            <option key={key} value={key}>{val.label}</option>
                          ))}
                        </select>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <p className="text-sm text-gray-400">Selecione uma oportunidade.</p>
          )}
        </div>
      </div>

      {pendingChange && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg max-w-md space-y-4 shadow-xl">
            <h3 className="font-bold text-lg text-gray-900">Confirmar Declaração Manual</h3>
            <p className="text-sm text-gray-600">
              A declaração manual de proposta ou status exige confirmação explícita. Deseja aplicar esta alteração no registo privado da empresa?
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setPendingChange(null)} className="px-4 py-2 bg-gray-100 text-gray-700 rounded text-sm font-medium hover:bg-gray-200">
                Cancelar
              </button>
              <button onClick={confirmManualChange} className="px-4 py-2 bg-primary text-white rounded text-sm font-medium hover:opacity-90">
                Confirmar e Registar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
