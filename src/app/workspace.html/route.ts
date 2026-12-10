import { NextResponse, type NextRequest } from 'next/server';
import { uuid } from '@/lib/data';

export function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams;
  const view = query.get('view');
  const id = query.get('id');
  let path = '/workspace';

  if (view && ['funding', 'wells', 'recovery', 'imports', 'reports', 'settings'].includes(view)) {
    path += `/${view}`;
  } else if (view === 'obligation' || view === 'well') {
    path += view === 'obligation' ? '/funding' : '/wells';
    if (id && uuid.test(id)) path += `/${id}`;
  }
  const filters = new URLSearchParams();
  for (const key of ['page', 'q']) {
    const value = query.get(key);
    if (value) filters.set(key, value);
  }
  return new NextResponse(null, {
    status: 308,
    headers: { Location: path + (filters.size ? `?${filters}` : '') },
  });
}
