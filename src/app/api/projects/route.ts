import { NextRequest, NextResponse } from 'next/server';
import { ensureDoorprizeTables, getSql, isDatabaseConfigured } from '@/lib/db';
import { getServerSession } from '@/lib/server-auth';
import { EventProject } from '@/lib/doorprize-types';

export const dynamic = 'force-dynamic';

/**
 * GET /api/projects
 * Mengambil seluruh proyek dari Cloud Database Neon Postgres.
 */
export async function GET() {
  const session = getServerSession();
  if (!session) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json({
      success: false,
      cloudEnabled: false,
      projects: [],
      activeProjectId: null,
    });
  }

  try {
    await ensureDoorprizeTables();
    const sql = getSql();
    const rows = await sql`
      SELECT id, name, config, attendees, prizes, winners, is_active, created_at, updated_at
      FROM doorprize_projects
      ORDER BY updated_at DESC
    `;

    const projects: EventProject[] = rows.map((r: any) => ({
      id: r.id,
      name: r.name,
      config: r.config || {},
      attendees: Array.isArray(r.attendees) ? r.attendees : [],
      prizes: Array.isArray(r.prizes) ? r.prizes : [],
      winners: Array.isArray(r.winners) ? r.winners : [],
      createdAt: r.created_at ? new Date(r.created_at).toISOString() : new Date().toISOString(),
      updatedAt: r.updated_at ? new Date(r.updated_at).toISOString() : new Date().toISOString(),
    }));

    const activeRow = rows.find((r: any) => r.is_active);
    const activeProjectId = activeRow ? activeRow.id : projects[0]?.id || null;

    return NextResponse.json({
      success: true,
      cloudEnabled: true,
      projects,
      activeProjectId,
    });
  } catch (err: any) {
    console.error('[API /api/projects GET] Error:', err);
    return NextResponse.json(
      { success: false, cloudEnabled: true, error: err?.message || 'Database error' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/projects
 * Menyimpan (upsert) proyek ke Cloud Database Neon Postgres dan menandainya sebagai proyek aktif.
 */
export async function POST(req: NextRequest) {
  const session = getServerSession();
  if (!session) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ success: false, cloudEnabled: false });
  }

  try {
    const body = await req.json();
    const project: EventProject | undefined = body?.project;
    const setAsActive: boolean = body?.setAsActive !== false;

    if (!project || !project.id || !project.name) {
      return NextResponse.json(
        { success: false, error: 'Data proyek tidak lengkap' },
        { status: 400 }
      );
    }

    await ensureDoorprizeTables();
    const sql = getSql();

    if (setAsActive) {
      await sql`UPDATE doorprize_projects SET is_active = FALSE WHERE id != ${project.id}`;
    }

    const configJson = JSON.stringify(project.config || {});
    const attendeesJson = JSON.stringify(project.attendees || []);
    const prizesJson = JSON.stringify(project.prizes || []);
    const winnersJson = JSON.stringify(project.winners || []);

    await sql`
      INSERT INTO doorprize_projects (id, name, config, attendees, prizes, winners, is_active, created_at, updated_at)
      VALUES (
        ${project.id},
        ${project.name},
        ${configJson}::jsonb,
        ${attendeesJson}::jsonb,
        ${prizesJson}::jsonb,
        ${winnersJson}::jsonb,
        ${setAsActive},
        ${project.createdAt || new Date().toISOString()}::timestamptz,
        NOW()
      )
      ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        config = EXCLUDED.config,
        attendees = EXCLUDED.attendees,
        prizes = EXCLUDED.prizes,
        winners = EXCLUDED.winners,
        is_active = CASE WHEN ${setAsActive} THEN TRUE ELSE doorprize_projects.is_active END,
        updated_at = NOW()
    `;

    return NextResponse.json({
      success: true,
      cloudEnabled: true,
      id: project.id,
      updatedAt: new Date().toISOString(),
    });
  } catch (err: any) {
    console.error('[API /api/projects POST] Error:', err);
    return NextResponse.json(
      { success: false, error: err?.message || 'Gagal menyimpan proyek ke database' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/projects?id=...
 * Menghapus proyek dari Cloud Database.
 */
export async function DELETE(req: NextRequest) {
  const session = getServerSession();
  if (!session) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ success: false, cloudEnabled: false });
  }

  try {
    const id = req.nextUrl.searchParams.get('id');
    if (!id) {
      return NextResponse.json({ success: false, error: 'Parameter id diperlukan' }, { status: 400 });
    }

    await ensureDoorprizeTables();
    const sql = getSql();
    await sql`DELETE FROM doorprize_projects WHERE id = ${id}`;

    return NextResponse.json({ success: true, deletedId: id });
  } catch (err: any) {
    console.error('[API /api/projects DELETE] Error:', err);
    return NextResponse.json(
      { success: false, error: err?.message || 'Gagal menghapus proyek' },
      { status: 500 }
    );
  }
}
