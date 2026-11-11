import type { NextRequest } from 'next/server';
import { companyProfileRequest } from '@/features/profile/infrastructure/company-profile-routes.server';

type Context = { params: Promise<{ resource: string }> };

export async function GET(request: NextRequest, { params }: Context) {
  const { resource } = await params;
  return companyProfileRequest(request, resource, 'GET');
}

export async function PATCH(request: NextRequest, { params }: Context) {
  const { resource } = await params;
  return companyProfileRequest(request, resource, 'PATCH');
}
