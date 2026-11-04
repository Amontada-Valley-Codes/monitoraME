import { COMPANY_DEMO_NORDESTE, MOCK_OPPORTUNITIES_PARTICIPATION, OpportunityDemo } from '../data/demo-participation';

class ParticipationAdapterService {
  private opportunities: OpportunityDemo[] = MOCK_OPPORTUNITIES_PARTICIPATION;

  async getCompanyProfile() {
    return COMPANY_DEMO_NORDESTE;
  }

  async getOpportunities(): Promise<OpportunityDemo[]> {
    return Promise.resolve(this.opportunities);
  }

  async updateParticipation(opportunityId: string, payload: Partial<OpportunityDemo>): Promise<void> {
    this.opportunities = this.opportunities.map(op => {
      if (op.id === opportunityId) {
        if (op.tipoJulgamento === 'global' && payload.lotes) {
          throw new Error('Oportunidades com julgamento global não permitem seleção parcial.');
        }
        return { ...op, ...payload };
      }
      return op;
    });
    return Promise.resolve();
  }
}

export const participationAdapter = new ParticipationAdapterService();
