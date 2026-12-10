import type { NextRequest } from 'next/server';
import { finishEmailFlow } from '@/lib/auth-callback';

export function GET(request: NextRequest) {
  return finishEmailFlow(request, 'recovery');
}
