'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui';
import { buildApiUrl, isApiErrorResponse } from '@/lib/api';

interface ActivityItem {
  id: string;
  key: string;
  position: number;
  title: string;
  description: string | null;
  type: string;
  isRequired: boolean;
  estimatedMinutes: number | null;
  externalUrl: string | null;
  instructions: string | null;
  resource: {
    id: string;
    title: string;
    url: string;
    provider: string | null;
    type: string;
    costType: string;
    verificationStatus: string;
  } | null;
}

interface StageItem {
  id: string;
  key: string;
  position: number;
  title: string;
  description: string | null;
  estimatedHours: number | null;
  prerequisites: { id: string; key: string; title: string; position: number }[];
  skills: { id: string; slug: string; name: string }[];
  activities: ActivityItem[];
}

interface RoadmapDetail {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  difficulty: string;
  estimatedHours: number | null;
  status: string;
  field: { id: string; slug: string; name: string } | null;
  careerRole: { id: string; slug: string; title: string } | null;
  version: {
    id: string;
    versionNumber: number;
    status: string;
    changelog: string | null;
    stages: StageItem[];
  };
}

export default function RoadmapDetailPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const slug = params.slug;

  const [roadmap, setRoadmap] = useState<RoadmapDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<{ message: string; requestId?: string } | null>(null);
  const [enrolling, setEnrolling] = useState(false);
  const [enrollMessage, setEnrollMessage] = useState<string | null>(null);
  const [enrollError, setEnrollError] = useState<string | null>(null);

  const loadRoadmap = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(buildApiUrl(`/roadmaps/${encodeURIComponent(slug)}`), {
        credentials: 'include',
      });
      const payload: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        if (isApiErrorResponse(payload)) {
          setError({ message: payload.error.message, requestId: payload.error.requestId });
        } else {
          setError({ message: 'Unable to load this roadmap.' });
        }
        return;
      }
      setRoadmap(payload as RoadmapDetail);
    } catch {
      setError({ message: 'Could not reach the Pathly API.' });
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    void loadRoadmap();
  }, [loadRoadmap]);

  async function handleEnroll() {
    if (!roadmap) return;
    setEnrolling(true);
    setEnrollError(null);
    setEnrollMessage(null);
    try {
      const res = await fetch(buildApiUrl('/enrollments'), {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ roadmapId: roadmap.id }),
      });
      const payload: unknown = await res.json().catch(() => null);

      if (res.status === 401) {
        router.push('/login');
        return;
      }
      if (res.status === 409) {
        setEnrollMessage('You are already enrolled in this roadmap.');
        return;
      }
      if (!res.ok) {
        if (isApiErrorResponse(payload)) {
          setEnrollError(payload.error.message);
        } else {
          setEnrollError('Could not enroll in this roadmap.');
        }
        return;
      }

      router.push('/dashboard');
    } catch {
      setEnrollError('Could not reach the Pathly API.');
    } finally {
      setEnrolling(false);
    }
  }

  if (loading) {
    return <LoadingState label="Loading roadmap…" />;
  }
  if (error) {
    return (
      <ErrorState
        message={error.message}
        requestId={error.requestId}
        onRetry={() => void loadRoadmap()}
      />
    );
  }
  if (!roadmap) {
    return (
      <EmptyState
        title="Roadmap not found"
        description="This roadmap may not exist or is not currently published."
        action={
          <Link href="/roadmaps" className="btn btn--secondary btn--sm">
            Back to roadmaps
          </Link>
        }
      />
    );
  }

  return (
    <>
      <p style={{ margin: '0 0 12px', fontSize: '0.875rem', color: 'var(--text-muted)' }}>
        <Link href="/roadmaps">← All roadmaps</Link>
      </p>

      <section className="hero">
        <span className="hero__eyebrow">
          {roadmap.field?.name ?? 'Roadmap'} · v{roadmap.version.versionNumber}
        </span>
        <h1 className="hero__title">{roadmap.title}</h1>
        {roadmap.description ? <p className="hero__subtitle">{roadmap.description}</p> : null}
        <div className="card__meta" style={{ marginBottom: 20 }}>
          <span>Level: {roadmap.difficulty}</span>
          {roadmap.estimatedHours !== null ? <span>Est. {roadmap.estimatedHours} hrs</span> : null}
          <span>{roadmap.version.stages.length} stage(s)</span>
          {roadmap.careerRole ? <span>Role: {roadmap.careerRole.title}</span> : null}
        </div>

        {enrollError ? (
          <div className="form-alert form-alert--error" role="alert" style={{ marginBottom: 14 }}>
            {enrollError}
          </div>
        ) : null}
        {enrollMessage ? (
          <div className="form-alert form-alert--success" role="status" style={{ marginBottom: 14 }}>
            {enrollMessage}{' '}
            <Link href="/dashboard" style={{ fontWeight: 600, textDecoration: 'underline' }}>
              Open dashboard
            </Link>
          </div>
        ) : null}

        <div className="hero__actions">
          <button
            type="button"
            className="btn btn--primary"
            disabled={enrolling || roadmap.version.status !== 'PUBLISHED'}
            onClick={() => void handleEnroll()}
          >
            {enrolling ? 'Enrolling…' : 'Enroll in roadmap'}
          </button>
          <Link href="/dashboard" className="btn btn--secondary">
            View dashboard
          </Link>
        </div>
      </section>

      <section className="section" aria-labelledby="stages-heading">
        <div className="section__header">
          <h2 id="stages-heading" className="section__title">
            Stages &amp; activities
          </h2>
          <p className="section__subtitle">Optional activities do not affect completion percentage</p>
        </div>

        {roadmap.version.stages.length === 0 ? (
          <EmptyState
            title="No stages yet"
            description="This roadmap version does not contain any stages yet."
          />
        ) : (
          <div className="stage-list">
            {roadmap.version.stages.map((stage) => (
              <article key={stage.id} className="card">
                <span className="card__tag">Stage {stage.position}</span>
                <h3 className="card__title">{stage.title}</h3>
                {stage.description ? <p className="card__body">{stage.description}</p> : null}
                {stage.prerequisites.length > 0 ? (
                  <div className="chip-list">
                    {stage.prerequisites.map((pre) => (
                      <span key={pre.id} className="chip">
                        Requires Stage {pre.position}: {pre.title}
                      </span>
                    ))}
                  </div>
                ) : null}

                <ul className="activity-list">
                  {stage.activities.map((activity) => {
                    const href = activity.resource?.url ?? activity.externalUrl;
                    return (
                      <li key={activity.id} className="activity-row">
                        <div className="activity-row__main">
                          <div>
                            <p className="activity-row__title">{activity.title}</p>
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
                          </div>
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
      </section>
    </>
  );
}
