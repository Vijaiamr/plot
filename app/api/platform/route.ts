import { NextRequest, NextResponse } from 'next/server';
import {
  executePlatformAction,
  getPlatformSnapshot,
  type ActionError,
} from '@/lib/server-store';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const snapshot = await getPlatformSnapshot();
    return NextResponse.json(snapshot, {
      status: 200,
      headers: {
        'Cache-Control': 'no-store, max-age=0',
      },
    });
  } catch (err) {
    console.error('GET /api/platform error:', err);
    return NextResponse.json(
      { error: 'Unable to load PlotScope platform state.' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      action?: string;
      actorId?: string;
      payload?: Record<string, unknown>;
    };

    if (!body || typeof body.action !== 'string') {
      return NextResponse.json(
        { ok: false, error: 'Missing required action parameter.' },
        { status: 400 }
      );
    }

    const { snapshot, result } = await executePlatformAction(
      body.action,
      typeof body.actorId === 'string' ? body.actorId : '',
      body.payload && typeof body.payload === 'object' ? body.payload : {}
    );

    return NextResponse.json(
      { ok: true, snapshot, result },
      {
        status: 200,
        headers: {
          'Cache-Control': 'no-store, max-age=0',
        },
      }
    );
  } catch (err: unknown) {
    if (
      err &&
      typeof err === 'object' &&
      'status' in err &&
      'message' in err
    ) {
      const actionErr = err as ActionError;
      return NextResponse.json(
        { ok: false, error: actionErr.message },
        { status: actionErr.status }
      );
    }
    console.error('POST /api/platform error:', err);
    return NextResponse.json(
      { ok: false, error: 'Internal server error processing action.' },
      { status: 500 }
    );
  }
}
