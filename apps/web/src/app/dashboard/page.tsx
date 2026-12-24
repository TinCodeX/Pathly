'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui';
import { buildApiUrl, isApiErrorResponse } from '@/lib/api';

interface ProgressSummary {
  completedRequired: number;
  totalRequired: number;
  completedOptional: number;
  totalOptional: number;
  percentage: number;
  isComplete: boolean;
}

interface EnrollmentSummary {
  id: string;
  status: string;
  roadmap: {
    id: string;
    slug: string;
    title: string;
    difficulty: string;
  };
  version: {
    id: string;
    versionNumber: number;
    stageCount: number;
  };
  progress: ProgressSummary;
}

interface EnrollmentActivity {
  id: string;
  key: string;
  position: number;
  title: string;
  type: string;
  isRequired: boolean;
  estimatedMinutes: number | null;
  externalUrl: string | null;
  resource: { title: string; url: string } | null;
  completed: boolean;
}

interface EnrollmentStage {
  id: string;
  key: string;
  position: number;
  title: string;
  description: string | null;
  unlocked: boolean;
  completed: boolean;
  progress: ProgressSummary;
  activities: EnrollmentActivity[];
}

interface EnrollmentDetail {
  id: string;
  status: string;
  roadmap: {
    id: string;
    slug: string;
    title: string;
    description: string | null;
  };
  version: {
    versionNumber: number;
  };
  progress: ProgressSummary;
  stages: EnrollmentStage[];
}

export default function DashboardPage() {
  const [enrollments, setEnrollments] = useState<EnrollmentSummary[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<EnrollmentDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [togglingKey, setTogglingKey] = useState<string | null>(null);
  const [unauthenticated, setUnauthenticated] = useState(false);
  const [error, setError] = useState<{ message: string; requestId?: string } | null>(null);

  const loadDetail = useCallback(async (enrollmentId: string) => {
    setDetailLoading(true);
    try {
      const res = await fetch(buildApiUrl(`/enrollments/${enrollmentId}`), {
        credentials: 'include',
      });
      const payload: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        if (isApiErrorResponse(payload)) {
          setError({ message: payload.error.message, requestId: payload.error.requestId });
        } else {
          setError({ message: 'Unable to load enrollment details.' });
        }
        return;
      }
      setDetail(payload as EnrollmentDetail);
    } catch {
      setError({ message: 'Could not reach the Pathly API.' });
    } finally {
      setDetailLoading(false);
    }
  }, []);

  const loadEnrollments = useCallback(async () => {
    setLoading(true);
    setError(null);
    setUnauthenticated(false);
    try {
      const res = await fetch(buildApiUrl('/enrollments'), { credentials: 'include' });
      const payload: unknown = await res.json().catch(() => null);
      if (res.status === 401) {
        setUnauthenticated(true);
        return;
      }
      if (!res.ok) {
        if (isApiErrorResponse(payload)) {
          setError({ message: payload.error.message, requestId: payload.error.requestId });
        } else {
          setError({ message: 'Unable to load your enrollments.' });
        }
        return;
      }
      const list = (payload as { data: EnrollmentSummary[] }).data;
      setEnrollments(list);
      const first = list[0];
      if (first) {
        setSelectedId(first.id);
        await loadDetail(first.id);
      } else {
        setSelectedId(null);
        setDetail(null);
      }
    } catch {
      setError({ message: 'Could not reach the Pathly API.' });
    } finally {
      setLoading(false);
    }
  }, [loadDetail]);

  useEffect(() => {
    void loadEnrollments();
  }, [loadEnrollments]);

  async function handleToggle(activity: EnrollmentActivity) {
    if (!detail) return;
    setTogglingKey(activity.key);
    setError(null);
    try {
      const res = await fetch(buildApiUrl(`/enrollments/${detail.id}/completions`), {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          activityKey: activity.key,
          completed: !activity.completed,
        }),
      });
      const payload: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        if (isApiErrorResponse(payload)) {
          setError({ message: payload.error.message, requestId: payload.error.requestId });
        } else {
          setError({ message: 'Could not update completion status.' });
        }
        return;
      }

      const updated = payload as EnrollmentDetail;
      setDetail(updated);
      setEnrollments((prev) =>
        prev.map((item) =>
          item.id === updated.id
            ? { ...item, status: updated.status, progress: updated.progress }
            : item,
        ),
      );
    } catch {
      setError({ message: 'Could not reach the Pathly API.' });
    } finally {
      setTogglingKey(null);
    }
  }

  return (
    <>
      <header className="page-header">
        <h1 className="page-header__title">Learning Dashboard</h1>
        <p className="page-header__subtitle">
          Track required activity progress across your pinned roadmap versions.
        </p>
      </header>

      {loading ? (
        <LoadingState label="Loading your enrollments…" />
      ) : unauthenticated ? (
        <EmptyState
          title="Sign in to track progress"
          description="Create an account or sign in to enroll in roadmaps and save your completed activities."
          action={
            <div className="hero__actions" style={{ justifyContent: 'center' }}>
              <Link href="/login" className="btn btn--primary btn--sm">
                Sign in
              </Link>
              <Link href="/register" className="btn btn--secondary btn--sm">
                Sign up
              </Link>
            </div>
          }
        />
      ) : error && enrollments.length === 0 ? (
        <ErrorState
          message={error.message}
          requestId={error.requestId}
          onRetry={() => void loadEnrollments()}
        />
      ) : enrollments.length === 0 ? (
        <EmptyState
          title="No active enrollments yet"
          description="Browse published roadmaps and enroll to start tracking your progress."
          action={
            <Link href="/roadmaps" className="btn btn--primary btn--sm">
              Browse roadmaps
            </Link>
          }
        />
      ) : (
        <>
          {error ? (
            <div className="form-alert form-alert--error" role="alert" style={{ marginBottom: 16 }}>
              {error.message}
            </div>
          ) : null}

          <div className="enrollment-layout">
            <aside className="enrollment-nav" aria-label="Enrolled roadmaps">
              {enrollments.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={
                    item.id === selectedId
                      ? 'enrollment-item enrollment-item--active'
                      : 'enrollment-item'
                  }
                  onClick={() => {
                    setSelectedId(item.id);
                    void loadDetail(item.id);
                  }}
                >
                  <div style={{ fontWeight: 600, fontSize: '0.9375rem' }}>
                    {item.roadmap.title}
                  </div>
                  <div
                    style={{
                      marginTop: 4,
                      fontSize: '0.8125rem',
                      color: 'var(--text-muted)',
                    }}
                  >
                    v{item.version.versionNumber} · {item.progress.percentage}% · {item.status}
                  </div>
                  <div className="progress-track" style={{ marginTop: 8 }}>
                    <div
                      className="progress-fill"
                      style={{ width: `${item.progress.percentage}%` }}
                    />
                  </div>
                </button>
              ))}
            </aside>

            <div>
              {detailLoading || !detail ? (
                <LoadingState label="Loading roadmap progress…" />
              ) : (
                <div className="stage-list">
                  <section className="card">
                    <div className="section__header" style={{ marginBottom: 8 }}>
                      <h2 className="section__title">{detail.roadmap.title}</h2>
                      <span className="chip chip--primary">
                        {detail.progress.percentage}% complete
                      </span>
                    </div>
                    <div className="progress-track" role="progressbar" aria-valuenow={detail.progress.percentage} aria-valuemin={0} aria-valuemax={100}>
                      <div
                        className="progress-fill"
                        style={{ width: `${detail.progress.percentage}%` }}
                      />
                    </div>
                    <p className="section__subtitle" style={{ marginTop: 10 }}>
                      Required: {detail.progress.completedRequired}/{detail.progress.totalRequired} ·
                      Optional: {detail.progress.completedOptional}/{detail.progress.totalOptional}{' '}
                      (excluded from %) · Pinned v{detail.version.versionNumber} · Status:{' '}
                      {detail.status}
                    </p>
                  </section>

                  {detail.stages.map((stage) => (
                    <article key={stage.id} className="card">
                      <div className="section__header" style={{ marginBottom: 6 }}>
                        <h3 className="card__title">
                          Stage {stage.position}: {stage.title}
                        </h3>
                        <span
                          className={
                            stage.completed
                              ? 'chip chip--verified'
                              : stage.unlocked
                                ? 'chip chip--primary'
                                : 'chip'
                          }
                        >
                          {stage.completed
                            ? 'Completed'
                            : stage.unlocked
                              ? `${stage.progress.percentage}%`
                              : 'Prerequisites pending'}
                        </span>
                      </div>
                      {stage.description ? <p className="card__body">{stage.description}</p> : null}

                      <ul className="activity-list">
                        {stage.activities.map((activity) => {
                          const href = activity.resource?.url ?? activity.externalUrl;
                          return (
                            <li key={activity.id} className="activity-row">
                              <div className="activity-row__main">
                                <input
                                  type="checkbox"
                                  className="activity-row__checkbox"
                                  id={`act-${activity.id}`}
                                  checked={activity.completed}
                                  disabled={togglingKey === activity.key}
                                  onChange={() => void handleToggle(activity)}
                                />
                                <label htmlFor={`act-${activity.id}`} style={{ cursor: 'pointer' }}>
                                  <span
                                    className={
                                      activity.completed
                                        ? 'activity-row__title activity-row__title--done'
                                        : 'activity-row__title'
                                    }
                                  >
                                    {activity.title}
                                  </span>
                                  <div className="activity-row__meta">
                                    <span
                                      className={
                                        activity.isRequired ? 'chip chip--primary' : 'chip'
                                      }
                                    >
                                      {activity.isRequired ? 'Required' : 'Optional'}
                                    </span>
                                    <span>{activity.type}</span>
                                    {activity.estimatedMinutes !== null ? (
                                      <span>{activity.estimatedMinutes} min</span>
                                    ) : null}
                                  </div>
                                </label>
                              </div>
                              {href ? (
                                <a
                                  href={href}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="btn btn--secondary btn--sm"
                                >
                                  Open ↗
                                </a>
                              ) : null}
                            </li>
                          );
                        })}
                      </ul>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </>
  );
}
