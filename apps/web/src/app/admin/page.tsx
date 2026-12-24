'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui';
import { buildApiUrl, isApiErrorResponse } from '@/lib/api';

interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  roles: string[];
}

interface ReportItem {
  id: string;
  reason: string;
  details: string | null;
  status: string;
  resolutionNote: string | null;
  createdAt: string;
  user: { id: string; fullName: string; email: string };
  resource: { id: string; title: string; url: string; verificationStatus: string };
}

interface AuditLogItem {
  id: string;
  actorId: string | null;
  actorEmail: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}

const MODERATOR_ROLES = new Set(['MODERATOR', 'CONTENT_ADMIN', 'SYSTEM_ADMIN']);

export default function AdminPage() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [notesByReport, setNotesByReport] = useState<Record<string, string>>({});
  const [updatingReportId, setUpdatingReportId] = useState<string | null>(null);
  const [error, setError] = useState<{ message: string; requestId?: string } | null>(null);
  const [loadingData, setLoadingData] = useState(false);

  const isModerator = Boolean(user?.roles.some((r) => MODERATOR_ROLES.has(r)));
  const isSystemAdmin = Boolean(user?.roles.includes('SYSTEM_ADMIN'));

  const loadAdminData = useCallback(async (currentUser: AuthUser) => {
    setLoadingData(true);
    setError(null);
    try {
      const canModerate = currentUser.roles.some((r) => MODERATOR_ROLES.has(r));
      const canViewAudit = currentUser.roles.includes('SYSTEM_ADMIN');

      if (canModerate) {
        const res = await fetch(buildApiUrl('/admin/reports?status=OPEN'), {
          credentials: 'include',
        });
        const payload: unknown = await res.json().catch(() => null);
        if (!res.ok) {
          if (isApiErrorResponse(payload)) {
            setError({ message: payload.error.message, requestId: payload.error.requestId });
          } else {
            setError({ message: 'Unable to load resource reports.' });
          }
          return;
        }
        setReports((payload as { data: ReportItem[] }).data);
      }

      if (canViewAudit) {
        const res = await fetch(buildApiUrl('/admin/audit-logs?limit=25'), {
          credentials: 'include',
        });
        const payload: unknown = await res.json().catch(() => null);
        if (!res.ok) {
          if (isApiErrorResponse(payload)) {
            setError({ message: payload.error.message, requestId: payload.error.requestId });
          } else {
            setError({ message: 'Unable to load audit logs.' });
          }
          return;
        }
        setAuditLogs((payload as { data: AuditLogItem[] }).data);
      }
    } catch {
      setError({ message: 'Could not reach the Pathly API.' });
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch(buildApiUrl('/auth/me'), { credentials: 'include' });
        if (!active) return;
        if (res.ok) {
          const payload = (await res.json()) as { user: AuthUser };
          setUser(payload.user);
          await loadAdminData(payload.user);
        }
      } catch {
        if (active) {
          setError({ message: 'Could not verify your session.' });
        }
      } finally {
        if (active) {
          setAuthChecked(true);
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [loadAdminData]);

  async function handleResolveReport(reportId: string, status: 'RESOLVED' | 'DISMISSED') {
    if (!user) return;
    setUpdatingReportId(reportId);
    setError(null);
    try {
      const note = notesByReport[reportId]?.trim();
      const res = await fetch(buildApiUrl(`/admin/reports/${reportId}`), {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status,
          resolutionNote: note ? note : undefined,
        }),
      });
      const payload: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        if (isApiErrorResponse(payload)) {
          setError({ message: payload.error.message, requestId: payload.error.requestId });
        } else {
          setError({ message: 'Unable to update report status.' });
        }
        return;
      }
      await loadAdminData(user);
    } catch {
      setError({ message: 'Could not reach the Pathly API.' });
    } finally {
      setUpdatingReportId(null);
    }
  }

  return (
    <>
      <header className="page-header">
        <h1 className="page-header__title">Admin &amp; Moderation</h1>
        <p className="page-header__subtitle">
          Review open resource reports and inspect append-only audit activity.
        </p>
      </header>

      {!authChecked ? (
        <LoadingState label="Checking permissions…" />
      ) : !user ? (
        <EmptyState
          title="Sign in required"
          description="Sign in with a moderator or administrator account to access this console."
          action={
            <Link href="/login" className="btn btn--primary btn--sm">
              Sign in
            </Link>
          }
        />
      ) : !isModerator ? (
        <ErrorState
          title="Access denied"
          message="Your account does not have moderator or administrator permissions."
        />
      ) : loadingData ? (
        <LoadingState label="Loading moderation queue and audit logs…" />
      ) : (
        <>
          {error ? (
            <div style={{ marginBottom: 20 }}>
              <ErrorState
                message={error.message}
                requestId={error.requestId}
                onRetry={() => void loadAdminData(user)}
              />
            </div>
          ) : null}

          <section className="section" style={{ marginTop: 0 }} aria-labelledby="reports-heading">
            <div className="section__header">
              <h2 id="reports-heading" className="section__title">
                Open resource reports ({reports.length})
              </h2>
            </div>

            {reports.length === 0 ? (
              <EmptyState
                title="No open reports"
                description="All submitted learning resource reports have been handled."
              />
            ) : (
              <div className="stage-list">
                {reports.map((report) => (
                  <article key={report.id} className="card">
                    <div className="chip-list" style={{ marginTop: 0, marginBottom: 8 }}>
                      <span className="chip chip--primary">{report.reason}</span>
                      <span className="chip">{report.status}</span>
                    </div>
                    <h3 className="card__title">{report.resource.title}</h3>
                    <p className="card__body">
                      Reported by {report.user.fullName} ({report.user.email}) ·{' '}
                      <a
                        href={report.resource.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: 'var(--primary)', fontWeight: 600 }}
                      >
                        Open link ↗
                      </a>
                    </p>
                    {report.details ? (
                      <p className="card__body" style={{ marginTop: 6 }}>
                        Details: {report.details}
                      </p>
                    ) : null}
                    <div className="toolbar" style={{ marginTop: 12, marginBottom: 0 }}>
                      <input
                        type="text"
                        className="toolbar__input"
                        placeholder="Resolution note (optional)…"
                        aria-label={`Resolution note for ${report.resource.title}`}
                        value={notesByReport[report.id] ?? ''}
                        onChange={(e) =>
                          setNotesByReport((prev) => ({ ...prev, [report.id]: e.target.value }))
                        }
                      />
                      <button
                        type="button"
                        className="btn btn--primary btn--sm"
                        disabled={updatingReportId === report.id}
                        onClick={() => void handleResolveReport(report.id, 'RESOLVED')}
                      >
                        Resolve
                      </button>
                      <button
                        type="button"
                        className="btn btn--secondary btn--sm"
                        disabled={updatingReportId === report.id}
                        onClick={() => void handleResolveReport(report.id, 'DISMISSED')}
                      >
                        Dismiss
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          {isSystemAdmin ? (
            <section className="section" aria-labelledby="audit-heading">
              <div className="section__header">
                <h2 id="audit-heading" className="section__title">
                  Recent audit logs ({auditLogs.length})
                </h2>
              </div>

              {auditLogs.length === 0 ? (
                <EmptyState
                  title="No audit events yet"
                  description="Sensitive admin mutations will appear here automatically."
                />
              ) : (
                <div className="card" style={{ overflowX: 'auto' }}>
                  <table className="audit-table">
                    <thead>
                      <tr>
                        <th>Timestamp</th>
                        <th>Action</th>
                        <th>Actor</th>
                        <th>Entity</th>
                      </tr>
                    </thead>
                    <tbody>
                      {auditLogs.map((log) => (
                        <tr key={log.id}>
                          <td>{new Date(log.createdAt).toLocaleString()}</td>
                          <td>
                            <code>{log.action}</code>
                          </td>
                          <td>{log.actorEmail ?? log.actorId ?? 'system'}</td>
                          <td>
                            {log.entityType}
                            {log.entityId ? ` (${log.entityId.slice(0, 8)}…)` : ''}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          ) : null}
        </>
      )}
    </>
  );
}
