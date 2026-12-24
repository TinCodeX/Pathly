'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui';
import { buildApiUrl, isApiErrorResponse } from '@/lib/api';

interface RoadmapItem {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  difficulty: string;
  estimatedHours: number | null;
  status: string;
  field: { id: string; slug: string; name: string } | null;
  careerRole: { id: string; slug: string; title: string } | null;
  latestVersion: {
    id: string;
    versionNumber: number;
    status: string;
    stageCount: number;
  } | null;
}

interface PaginatedPayload<T> {
  data: T[];
}

export default function RoadmapsPage() {
  const [query, setQuery] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [roadmaps, setRoadmaps] = useState<RoadmapItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<{ message: string; requestId?: string } | null>(null);

  const loadRoadmaps = useCallback(async (search: string, level: string) => {
    setLoading(true);
    setError(null);
    const params = new URLSearchParams();
    if (search.trim()) params.set('q', search.trim());
    if (level) params.set('difficulty', level);
    const qs = params.toString() ? `?${params.toString()}` : '';

    try {
      const res = await fetch(buildApiUrl(`/roadmaps${qs}`), { credentials: 'include' });
      const payload: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        if (isApiErrorResponse(payload)) {
          setError({ message: payload.error.message, requestId: payload.error.requestId });
        } else {
          setError({ message: 'Unable to load roadmaps right now.' });
        }
        return;
      }
      setRoadmaps((payload as PaginatedPayload<RoadmapItem>).data);
    } catch {
      setError({ message: 'Could not reach the Pathly API.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRoadmaps(query, difficulty);
  }, [loadRoadmaps, query, difficulty]);

  return (
    <>
      <header className="page-header">
        <h1 className="page-header__title">Learning Roadmaps</h1>
        <p className="page-header__subtitle">
          Published, versioned roadmaps organized into sequenced stages and required activities.
        </p>
      </header>

      <div className="toolbar">
        <input
          type="search"
          className="toolbar__input"
          placeholder="Search roadmaps…"
          aria-label="Search roadmaps"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select
          className="toolbar__select"
          aria-label="Filter by difficulty"
          value={difficulty}
          onChange={(e) => setDifficulty(e.target.value)}
        >
          <option value="">All levels</option>
          <option value="BEGINNER">Beginner</option>
          <option value="INTERMEDIATE">Intermediate</option>
          <option value="ADVANCED">Advanced</option>
        </select>
      </div>

      {loading ? (
        <LoadingState label="Loading roadmaps…" />
      ) : error ? (
        <ErrorState
          message={error.message}
          requestId={error.requestId}
          onRetry={() => void loadRoadmaps(query, difficulty)}
        />
      ) : roadmaps.length === 0 ? (
        <EmptyState
          title="No roadmaps found"
          description="Try clearing your search or difficulty filter to see published roadmaps."
        />
      ) : (
        <div className="grid grid--2">
          {roadmaps.map((roadmap) => (
            <article key={roadmap.id} className="card">
              <span className="card__tag">{roadmap.field?.name ?? 'Roadmap'}</span>
              <h2 className="card__title">{roadmap.title}</h2>
              {roadmap.description ? <p className="card__body">{roadmap.description}</p> : null}
              <div className="card__meta">
                <span>Level: {roadmap.difficulty}</span>
                {roadmap.estimatedHours !== null ? (
                  <span>Est. {roadmap.estimatedHours} hrs</span>
                ) : null}
                {roadmap.latestVersion ? (
                  <span>
                    v{roadmap.latestVersion.versionNumber} · {roadmap.latestVersion.stageCount}{' '}
                    stage{roadmap.latestVersion.stageCount === 1 ? '' : 's'}
                  </span>
                ) : null}
              </div>
              {roadmap.careerRole ? (
                <div className="chip-list">
                  <span className="chip chip--primary">{roadmap.careerRole.title}</span>
                </div>
              ) : null}
              <Link href={`/roadmaps/${roadmap.slug}`} className="card__link">
                View roadmap →
              </Link>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
