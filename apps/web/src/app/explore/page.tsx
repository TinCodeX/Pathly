'use client';

import { useCallback, useEffect, useState } from 'react';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui';
import { buildApiUrl, isApiErrorResponse } from '@/lib/api';

interface SubfieldItem {
  id: string;
  slug: string;
  name: string;
}

interface SkillItem {
  id: string;
  slug: string;
  name: string;
  category: string | null;
}

interface FieldItem {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  subfields: SubfieldItem[];
  skills: SkillItem[];
}

interface RoleItem {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  demandLevel: string | null;
  skills: SkillItem[];
}

interface PaginatedPayload<T> {
  data: T[];
}

export default function ExplorePage() {
  const [query, setQuery] = useState('');
  const [fields, setFields] = useState<FieldItem[]>([]);
  const [roles, setRoles] = useState<RoleItem[]>([]);
  const [skills, setSkills] = useState<SkillItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<{ message: string; requestId?: string } | null>(null);

  const loadCatalog = useCallback(async (search: string) => {
    setLoading(true);
    setError(null);
    const params = new URLSearchParams();
    if (search.trim()) {
      params.set('q', search.trim());
    }
    const qs = params.toString() ? `?${params.toString()}` : '';

    try {
      const [fieldsRes, rolesRes, skillsRes] = await Promise.all([
        fetch(buildApiUrl(`/fields${qs}`)),
        fetch(buildApiUrl(`/roles${qs}`)),
        fetch(buildApiUrl(`/skills${qs}`)),
      ]);

      for (const res of [fieldsRes, rolesRes, skillsRes]) {
        if (!res.ok) {
          const payload: unknown = await res.json().catch(() => null);
          if (isApiErrorResponse(payload)) {
            setError({ message: payload.error.message, requestId: payload.error.requestId });
          } else {
            setError({ message: 'Unable to load the catalog right now.' });
          }
          return;
        }
      }

      const [fieldsJson, rolesJson, skillsJson] = (await Promise.all([
        fieldsRes.json(),
        rolesRes.json(),
        skillsRes.json(),
      ])) as [
        PaginatedPayload<FieldItem>,
        PaginatedPayload<RoleItem>,
        PaginatedPayload<SkillItem>,
      ];

      setFields(fieldsJson.data);
      setRoles(rolesJson.data);
      setSkills(skillsJson.data);
    } catch {
      setError({ message: 'Could not reach the Pathly API.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCatalog(query);
  }, [loadCatalog, query]);

  return (
    <>
      <header className="page-header">
        <h1 className="page-header__title">Explore Tech Fields &amp; Roles</h1>
        <p className="page-header__subtitle">
          Browse technology fields, one-level specializations, career roles, and core skills.
        </p>
      </header>

      <div className="toolbar">
        <input
          type="search"
          className="toolbar__input"
          placeholder="Search fields, roles, or skills…"
          aria-label="Search catalog"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {loading ? (
        <LoadingState label="Loading catalog…" />
      ) : error ? (
        <ErrorState
          message={error.message}
          requestId={error.requestId}
          onRetry={() => void loadCatalog(query)}
        />
      ) : fields.length === 0 && roles.length === 0 && skills.length === 0 ? (
        <EmptyState
          title="No matching catalog items"
          description="Try a broader search term to explore available technology fields, roles, and skills."
        />
      ) : (
        <>
          <section className="section" aria-labelledby="explore-fields">
            <div className="section__header">
              <h2 id="explore-fields" className="section__title">
                Technology fields ({fields.length})
              </h2>
            </div>
            {fields.length === 0 ? (
              <EmptyState title="No fields found" description="No published fields match your filter." />
            ) : (
              <div className="grid grid--3">
                {fields.map((field) => (
                  <article key={field.id} className="card">
                    <span className="card__tag">Field</span>
                    <h3 className="card__title">{field.name}</h3>
                    {field.description ? <p className="card__body">{field.description}</p> : null}
                    {field.subfields.length > 0 ? (
                      <div className="chip-list">
                        {field.subfields.map((sub) => (
                          <span key={sub.id} className="chip chip--primary">
                            {sub.name}
                          </span>
                        ))}
                      </div>
                    ) : null}
                  </article>
                ))}
              </div>
            )}
          </section>

          <section className="section" aria-labelledby="explore-roles">
            <div className="section__header">
              <h2 id="explore-roles" className="section__title">
                Career roles ({roles.length})
              </h2>
            </div>
            {roles.length === 0 ? (
              <EmptyState title="No roles found" description="No published career roles match your filter." />
            ) : (
              <div className="grid grid--3">
                {roles.map((role) => (
                  <article key={role.id} className="card">
                    <span className="card__tag">
                      {role.demandLevel ? `${role.demandLevel.replace('_', ' ')} demand` : 'Role'}
                    </span>
                    <h3 className="card__title">{role.title}</h3>
                    {role.description ? <p className="card__body">{role.description}</p> : null}
                    {role.skills.length > 0 ? (
                      <div className="chip-list">
                        {role.skills.slice(0, 5).map((skill) => (
                          <span key={skill.id} className="chip">
                            {skill.name}
                          </span>
                        ))}
                      </div>
                    ) : null}
                  </article>
                ))}
              </div>
            )}
          </section>

          <section className="section" aria-labelledby="explore-skills">
            <div className="section__header">
              <h2 id="explore-skills" className="section__title">
                Skills ({skills.length})
              </h2>
            </div>
            <div className="card">
              <div className="chip-list" style={{ marginTop: 0 }}>
                {skills.map((skill) => (
                  <span key={skill.id} className="chip">
                    {skill.name}
                  </span>
                ))}
              </div>
            </div>
          </section>
        </>
      )}
    </>
  );
}
