'use client';

import { useCallback, useEffect, useState } from 'react';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui';
import { buildApiUrl, isApiErrorResponse } from '@/lib/api';

interface ResourceItem {
  id: string;
  title: string;
  url: string;
  description: string | null;
  provider: string | null;
  type: string;
  difficulty: string;
  costType: string;
  estimatedMinutes: number | null;
  verificationStatus: string;
  skills: { id: string; slug: string; name: string }[];
}

interface PaginatedPayload<T> {
  data: T[];
}

export default function ResourcesPage() {
  const [query, setQuery] = useState('');
  const [type, setType] = useState('');
  const [costType, setCostType] = useState('');
  const [resources, setResources] = useState<ResourceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<{ message: string; requestId?: string } | null>(null);

  const loadResources = useCallback(async (search: string, resourceType: string, cost: string) => {
    setLoading(true);
    setError(null);
    const params = new URLSearchParams();
    if (search.trim()) params.set('q', search.trim());
    if (resourceType) params.set('type', resourceType);
    if (cost) params.set('costType', cost);
    const qs = params.toString() ? `?${params.toString()}` : '';

    try {
      const res = await fetch(buildApiUrl(`/resources${qs}`), { credentials: 'include' });
      const payload: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        if (isApiErrorResponse(payload)) {
          setError({ message: payload.error.message, requestId: payload.error.requestId });
        } else {
          setError({ message: 'Unable to load resources right now.' });
        }
        return;
      }
      setResources((payload as PaginatedPayload<ResourceItem>).data);
    } catch {
      setError({ message: 'Could not reach the Pathly API.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadResources(query, type, costType);
  }, [loadResources, query, type, costType]);

  return (
    <>
      <header className="page-header">
        <h1 className="page-header__title">Learning Resources</h1>
        <p className="page-header__subtitle">
          Curated external guides, documentation, courses, and tools with verification status.
        </p>
      </header>

      <div className="toolbar">
        <input
          type="search"
          className="toolbar__input"
          placeholder="Search resources…"
          aria-label="Search resources"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select
          className="toolbar__select"
          aria-label="Filter by type"
          value={type}
          onChange={(e) => setType(e.target.value)}
        >
          <option value="">All types</option>
          <option value="DOCUMENTATION">Documentation</option>
          <option value="COURSE">Course</option>
          <option value="ARTICLE">Article</option>
          <option value="VIDEO">Video</option>
          <option value="BOOK">Book</option>
          <option value="TOOL">Tool</option>
        </select>
        <select
          className="toolbar__select"
          aria-label="Filter by cost"
          value={costType}
          onChange={(e) => setCostType(e.target.value)}
        >
          <option value="">All pricing</option>
          <option value="FREE">Free</option>
          <option value="FREEMIUM">Freemium</option>
          <option value="PAID">Paid</option>
        </select>
      </div>

      {loading ? (
        <LoadingState label="Loading resources…" />
      ) : error ? (
        <ErrorState
          message={error.message}
          requestId={error.requestId}
          onRetry={() => void loadResources(query, type, costType)}
        />
      ) : resources.length === 0 ? (
        <EmptyState
          title="No resources found"
          description="Try adjusting your search or filters to view curated learning resources."
        />
      ) : (
        <div className="grid grid--2">
          {resources.map((resource) => (
            <article key={resource.id} className="card">
              <div className="chip-list" style={{ marginTop: 0, marginBottom: 10 }}>
                <span className="chip chip--primary">{resource.type}</span>
                <span className="chip">{resource.costType}</span>
                {resource.verificationStatus === 'VERIFIED' ? (
                  <span className="chip chip--verified">VERIFIED</span>
                ) : (
                  <span className="chip">{resource.verificationStatus}</span>
                )}
              </div>
              <h2 className="card__title">{resource.title}</h2>
              {resource.description ? <p className="card__body">{resource.description}</p> : null}
              <div className="card__meta">
                {resource.provider ? <span>{resource.provider}</span> : null}
                <span>{resource.difficulty}</span>
                {resource.estimatedMinutes !== null ? (
                  <span>{resource.estimatedMinutes} min</span>
                ) : null}
              </div>
              {resource.skills.length > 0 ? (
                <div className="chip-list">
                  {resource.skills.map((skill) => (
                    <span key={skill.id} className="chip">
                      {skill.name}
                    </span>
                  ))}
                </div>
              ) : null}
              <a
                href={resource.url}
                target="_blank"
                rel="noopener noreferrer"
                className="card__link"
              >
                Open resource ↗
              </a>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
