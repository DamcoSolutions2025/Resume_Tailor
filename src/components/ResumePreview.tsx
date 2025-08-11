import React from "react";

export type ResumeData = {
  name?: string;
  title?: string;
  contact?: {
    email?: string;
    phone?: string;
    location?: string;
    links?: string[];
  };
  summary?: string;
  skills?: string[];
  achievements?: string[];
  experience?: Array<{
    company?: string;
    role?: string;
    start?: string;
    end?: string;
    bullets?: string[];
  }>;
  education?: Array<{
    institution?: string;
    degree?: string;
    year?: string;
    details?: string;
  }>;
  projects?: Array<{
    name?: string;
    link?: string;
    description?: string;
    bullets?: string[];
  }>;
  certifications?: Array<{
    name?: string;
    issuer?: string;
    date?: string;
    credentialId?: string;
    verificationUrl?: string;
  }>;
};

export const ResumePreview = React.forwardRef<HTMLDivElement, { data: ResumeData }>(
  ({ data }, ref) => {
    const d = data || {};
    return (
      <article ref={ref} className="w-full bg-card text-card-foreground rounded-xl border p-8 md:p-10 shadow-sm print:shadow-none print:border-0">
        {/* Header */}
        <header className="flex flex-col gap-1 border-b pb-4">
          <h2 className="text-3xl font-semibold tracking-tight">{d.name || "Your Name"}</h2>
          <p className="text-muted-foreground">{d.title || "Target Role / Specialty"}</p>
          <div className="mt-2 flex flex-wrap gap-3 text-sm text-muted-foreground">
            {d.contact?.email && <span>{d.contact.email}</span>}
            {d.contact?.phone && <span>• {d.contact.phone}</span>}
            {d.contact?.location && <span>• {d.contact.location}</span>}
            {d.contact?.links?.map((l, i) => (
              <a key={i} href={l} className="text-primary hover:underline" rel="noopener noreferrer" target="_blank">
                • {l}
              </a>
            ))}
          </div>
        </header>

        {/* Summary */}
        {d.summary && (
          <section aria-label="Professional Summary" className="mt-6">
            <h3 className="text-lg font-semibold mb-2">Summary</h3>
            <p className="leading-relaxed text-[0.95rem] text-foreground/90">{d.summary}</p>
          </section>
        )}

        {/* Skills */}
        {d.skills && d.skills.length > 0 && (
          <section aria-label="Skills" className="mt-6">
            <h3 className="text-lg font-semibold mb-2">Skills</h3>
            <ul className="flex flex-wrap gap-2">
              {d.skills.map((s, i) => (
                <li key={i} className="rounded-md border px-2.5 py-1 text-sm bg-secondary text-secondary-foreground">
                  {s}
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Achievements */}
        {d.achievements && d.achievements.length > 0 && (
          <section aria-label="Achievements" className="mt-6">
            <h3 className="text-lg font-semibold mb-2">Achievements</h3>
            <ul className="list-disc pl-5 space-y-1 text-[0.95rem]">
              {d.achievements.map((a, i) => (
                <li key={i}>{a}</li>
              ))}
            </ul>
          </section>
        )}

        {/* Experience */}
        {d.experience && d.experience.length > 0 && (
          <section aria-label="Experience" className="mt-6">
            <h3 className="text-lg font-semibold mb-3">Experience</h3>
            <div className="flex flex-col gap-5">
              {d.experience.map((exp, i) => (
                <div key={i} className="">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="font-medium text-[1.05rem]">{exp.role || "Role"}</p>
                    <p className="text-sm text-muted-foreground">{[exp.start, exp.end].filter(Boolean).join(" – ")}</p>
                  </div>
                  <p className="text-muted-foreground">{exp.company}</p>
                  {exp.bullets && exp.bullets.length > 0 && (
                    <ul className="mt-2 list-disc pl-5 space-y-1 text-[0.95rem]">
                      {exp.bullets.map((b, j) => (
                        <li key={j}>{b}</li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Projects */}
        {d.projects && d.projects.length > 0 && (
          <section aria-label="Projects" className="mt-6">
            <h3 className="text-lg font-semibold mb-3">Projects</h3>
            <div className="flex flex-col gap-5">
              {d.projects.map((p, i) => (
                <div key={i}>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="font-medium text-[1.05rem]">
                      {p.name}
                      {p.link && (
                        <a href={p.link} target="_blank" rel="noreferrer" className="ml-2 text-primary hover:underline">
                          {p.link}
                        </a>
                      )}
                    </p>
                  </div>
                  <p className="text-muted-foreground">{p.description}</p>
                  {p.bullets && p.bullets.length > 0 && (
                    <ul className="mt-2 list-disc pl-5 space-y-1 text-[0.95rem]">
                      {p.bullets.map((b, j) => (
                        <li key={j}>{b}</li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Certifications */}
        {d.certifications && d.certifications.length > 0 && (
          <section aria-label="Certifications" className="mt-6">
            <h3 className="text-lg font-semibold mb-2">Certifications</h3>
            <div className="flex flex-col gap-3">
              {d.certifications.map((c, i) => (
                <div key={i} className="text-[0.95rem]">
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span className="font-medium">{c.name}</span>
                    {c.issuer && <span className="text-muted-foreground">• {c.issuer}</span>}
                    {c.date && <span className="text-muted-foreground">• {c.date}</span>}
                  </div>
                  <div className="text-muted-foreground">
                    {c.credentialId && <span>Credential ID: {c.credentialId}</span>}
                    {c.verificationUrl && (
                      <>
                        {c.credentialId ? " • " : ""}
                        <a href={c.verificationUrl} target="_blank" rel="noreferrer" className="text-primary hover:underline">
                          Verify
                        </a>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Education */}
        {d.education && d.education.length > 0 && (
          <section aria-label="Education" className="mt-6">
            <h3 className="text-lg font-semibold mb-2">Education</h3>
            <div className="flex flex-col gap-3">
              {d.education.map((e, i) => (
                <div key={i} className="flex items-baseline justify-between flex-wrap gap-2">
                  <p className="font-medium">{e.institution}</p>
                  <p className="text-sm text-muted-foreground">{e.year}</p>
                  <p className="text-muted-foreground w-full">{[e.degree, e.details].filter(Boolean).join(" • ")}</p>
                </div>
              ))}
            </div>
          </section>
        )}
      </article>
    );
  }
);

ResumePreview.displayName = "ResumePreview";
