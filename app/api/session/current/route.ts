import { revokeSessionHandler } from '@/features/auth/session-revocation.server';
import { NextRequest } from 'next/server';

export async function DELETE(request: NextRequest) {
  return revokeSessionHandler(request, 'current');
}
