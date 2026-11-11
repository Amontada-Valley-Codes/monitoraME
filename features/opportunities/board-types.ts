export type CompanyStageDto = {
  id: string;
  name: string;
  order: number;
  category: 'OPEN' | 'WON' | 'LOST' | 'ARCHIVED';
  isActive: boolean;
};

export type AttentionDto = { overdue: boolean; unassigned: boolean; stalled: boolean; blocked: boolean };
export type SavedOpportunityCardDto = {
  id: string;
  procurementId: string;
  snapshot: Record<string, unknown>;
  matchSnapshot: Record<string, unknown> | null;
  status: 'ACTIVE' | 'ARCHIVED';
  stageId: string;
  stage: CompanyStageDto;
  assignee: { id: string; name: string } | null;
  instruction: string | null;
  dueAt: string | null;
  priority: 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT' | null;
  blocked: boolean;
  blockReason: string | null;
  attention: AttentionDto;
  updatedAt?: string | null;
};
export type OpportunityBoardDto = {
  stages: CompanyStageDto[];
  items: SavedOpportunityCardDto[];
  nextCursor: string | null;
  cursorsByStage?: Record<string, string | null>;
  totalsByStage?: Record<string, number>;
};
export type MoveStageRequestDto = { targetStageId: string; expectedUpdatedAt?: string };
export type BlockRequestDto = { blocked: boolean; reason?: string | null };

export type OpportunityListColumn = 'name' | 'assignee' | 'stage' | 'organizationName' | 'municipality' | 'publishedAt' | 'deadline' | 'internalDeadline' | 'priority' | 'officialStatus' | 'compatibility' | 'instruction' | 'attention';
export type OpportunityListSort = { field: 'createdAt' | 'deadline' | 'internalDeadline' | 'priority' | 'stage' | 'assignee'; direction: 'asc' | 'desc' };
export type OpportunityListQueryDto = {
  filters?: Record<string, unknown>;
  groupBy?: 'stage';
  sort?: OpportunityListSort[];
  columns?: OpportunityListColumn[];
  limit?: number;
  cursor?: string;
};
export type OpportunityListItemDto = {
  id: string;
  savedOpportunityId: string;
  noticeId: string;
  name: string;
  stage: CompanyStageDto;
  assignee: { id: string; name: string } | null;
  organizationName: string | null;
  municipality: string | null;
  publishedAt: string | null;
  deadline: string | null;
  internalDeadline: string | null;
  priority: string | null;
  status: 'ACTIVE' | 'ARCHIVED';
  officialStatus: string | null;
  compatibility: string | null;
  instruction: string | null;
  attention: AttentionDto;
};
export type OpportunityListGroupDto = { stage: CompanyStageDto; items: OpportunityListItemDto[]; total: number };
export type OpportunityListResponseDto = {
  items?: OpportunityListItemDto[];
  groups?: OpportunityListGroupDto[];
  page: { nextCursor: string | null; total: number };
  summary: { total: number; overdue: number; unassigned: number; stalled: number; blocked: number };
  columns: OpportunityListColumn[];
};
