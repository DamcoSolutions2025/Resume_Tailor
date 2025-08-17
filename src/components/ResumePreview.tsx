import { forwardRef } from "react";

// Safe HTML renderer component
const SafeHtmlSpan = ({ html, className, fallback }: { html: string; className?: string; fallback?: string }) => {
  try {
    return <span className={className} dangerouslySetInnerHTML={{ __html: html || fallback || '' }} />;
  } catch (error) {
    console.warn('SafeHtmlSpan error:', error);
    return <span className={className}>{fallback || html || ''}</span>;
  }
};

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

interface ResumePreviewProps {
  data?: ResumeData;
}

const ResumePreview = forwardRef<HTMLDivElement, ResumePreviewProps>(
  ({ data }, ref) => {
    const d = data || {};
    
    // Check if there's meaningful content to display
    const hasContent = d.name || d.title || d.summary || 
      (d.experience && d.experience.length > 0) ||
      (d.skills && d.skills.length > 0) ||
      (d.education && d.education.length > 0) ||
      (d.projects && d.projects.length > 0) ||
      (d.certifications && d.certifications.length > 0) ||
      (d.achievements && d.achievements.length > 0);

    // ATS Keywords to bold (comprehensive technical terms)
    const atsKeywords = [
      // Programming Languages
      'React', 'Angular', 'Vue', 'JavaScript', 'TypeScript', 'Node.js', 'Python', 'Java', 'C++', 'C#', 'Go', 'Rust', 'PHP', 'Ruby',
      // Cloud & DevOps
      'AWS', 'Azure', 'GCP', 'Docker', 'Kubernetes', 'Jenkins', 'CI/CD', 'DevOps', 'Terraform', 'Ansible',
      // Databases & APIs
      'MongoDB', 'PostgreSQL', 'MySQL', 'Redis', 'Elasticsearch', 'GraphQL', 'REST', 'API', 'Microservices',
      // Tools & Methodologies
      'Git', 'GitHub', 'GitLab', 'Jira', 'Agile', 'Scrum', 'Kanban', 'TDD', 'BDD', 'Unit Testing',
      // Frontend Technologies
      'HTML', 'CSS', 'SASS', 'SCSS', 'Tailwind', 'Bootstrap', 'Material-UI', 'Figma', 'Adobe',
      // General Terms
      'Frontend', 'Backend', 'Full-stack', 'Full Stack', 'Cloud', 'Testing', 'Performance', 'Optimization',
      'Responsive', 'Mobile', 'Web', 'Application', 'Development', 'Engineering', 'Architecture'
    ];

    const boldKeywords = (text: string) => {
      if (!text || typeof text !== 'string') return text || '';
      
      try {
        let result = text;
        atsKeywords.forEach(keyword => {
          // Escape special regex characters in keyword
          const escapedKeyword = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          const regex = new RegExp(`\\b${escapedKeyword}\\b`, 'gi');
          result = result.replace(regex, `<strong>${keyword}</strong>`);
        });
        return result;
      } catch (error) {
        console.warn('Error in boldKeywords:', error);
        return text;
      }
    };
    
    return (
      <article 
        ref={ref} 
        className="w-full bg-white text-gray-900 shadow-lg print:shadow-none overflow-visible" 
        style={{ minHeight: '11in', width: '8.5in' }}
      >
        {!hasContent ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center text-gray-400">
              <div className="text-6xl mb-4">📄</div>
              <p className="text-lg font-medium">Resume Preview</p>
              <p className="text-sm">Generate your resume to see the preview</p>
            </div>
          </div>
        ) : (
          <div className="flex min-h-full">
            {/* Left Sidebar - Dark Theme */}
            <div className="w-[35%] bg-slate-700 text-white p-4 flex flex-col min-h-full">

              {/* Contact Section */}
              {(d.contact?.phone || d.contact?.email || d.contact?.location || (d.contact?.links && d.contact.links.length > 0)) && (
                <section className="mb-6">
                  <h3 className="text-base font-bold mb-3 pb-1 border-b border-slate-500 uppercase tracking-wide">CONTACT</h3>
                  <div className="space-y-2 text-xs">
                    {d.contact?.phone && (
                      <div className="flex items-center gap-2">
                        <span className="text-slate-300">📞</span>
                        <span>{d.contact.phone}</span>
                      </div>
                    )}
                    {d.contact?.email && (
                      <div className="flex items-center gap-2">
                        <span className="text-slate-300">✉️</span>
                        <span className="break-all">{d.contact.email}</span>
                      </div>
                    )}
                    {d.contact?.location && (
                      <div className="flex items-center gap-2">
                        <span className="text-slate-300">📍</span>
                        <span>{d.contact.location}</span>
                      </div>
                    )}
                    {d.contact?.links?.map((link: string, i: number) => (
                      <div key={i} className="flex items-center gap-2">
                        <span className="text-slate-300">🔗</span>
                        <span className="break-all text-xs">{link.replace(/^https?:\/\//, '')}</span>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Education Section */}
              {d.education && d.education.length > 0 && (
                <section className="mb-6">
                  <h3 className="text-base font-bold mb-3 pb-1 border-b border-slate-500 uppercase tracking-wide">EDUCATION</h3>
                  <div className="space-y-3">
                    {d.education.map((edu, i: number) => (
                      <div key={i} className="text-xs">
                        <div className="font-semibold text-white">{edu.year}</div>
                        <div className="font-medium text-slate-200">{edu.degree}</div>
                        <div className="text-slate-300">{edu.institution}</div>
                        {edu.details && <div className="text-slate-400 text-xs mt-1">{edu.details}</div>}
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Skills Section */}
              {d.skills && d.skills.length > 0 && (
                <section className="mb-6">
                  <h3 className="text-base font-bold mb-3 pb-1 border-b border-slate-500 uppercase tracking-wide">TECHNICAL SKILLS</h3>
                  <div className="space-y-1">
                    {d.skills.map((skill: string, i: number) => (
                      <div key={i} className="flex items-center gap-2 text-xs">
                        <span className="w-1.5 h-1.5 bg-blue-400 rounded-full flex-shrink-0"></span>
                        <SafeHtmlSpan 
                          html={boldKeywords(skill || '')} 
                          className="text-slate-200" 
                          fallback={skill || ''}
                        />
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Accomplishments Section */}
              {d.achievements && d.achievements.length > 0 && (
                <section className="mb-6">
                  <h3 className="text-base font-bold mb-3 pb-1 border-b border-slate-500 uppercase tracking-wide">KEY ACHIEVEMENTS</h3>
                  <div className="space-y-2">
                    {d.achievements.map((achievement: string, i: number) => (
                      <div key={i} className="flex items-start gap-2 text-xs">
                        <span className="text-yellow-400 mt-0.5 font-bold">★</span>
                        <SafeHtmlSpan 
                          html={boldKeywords(achievement || '')} 
                          className="text-slate-200 leading-relaxed" 
                          fallback={achievement || ''}
                        />
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Certifications */}
              {d.certifications && d.certifications.length > 0 && (
                <section>
                  <h3 className="text-base font-bold mb-3 pb-1 border-b border-slate-500 uppercase tracking-wide">CERTIFICATIONS</h3>
                  <div className="space-y-2">
                    {d.certifications.map((cert, i: number) => (
                      <div key={i} className="text-xs">
                        <div className="font-medium text-white">{cert.name}</div>
                        <div className="text-slate-300">{cert.issuer}</div>
                        <div className="text-slate-400 text-xs">{cert.date}</div>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>

            {/* Right Main Content */}
            <div className="flex-1 p-6">
              {/* Header */}
              <header className="mb-6">
                <h1 className="text-3xl font-bold text-gray-900 mb-1 uppercase tracking-wide">
                  {d.name || "YOUR NAME"}
                </h1>
                <h2 className="text-lg text-gray-600 font-medium uppercase tracking-wider">
                  {d.title || "SOFTWARE ENGINEER (FRONTEND)"}
                </h2>
                <div className="w-full h-0.5 bg-gray-300 mt-3"></div>
              </header>

              {/* Profile Section */}
              {d.summary && (
                <section className="mb-5">
                  <h3 className="text-lg font-bold text-gray-900 mb-2 uppercase tracking-wide">PROFILE</h3>
                  <SafeHtmlSpan 
                    html={boldKeywords(d.summary || '')} 
                    className="text-gray-700 leading-relaxed text-justify text-sm block" 
                    fallback={d.summary || ''}
                  />
                </section>
              )}

              {/* Work Experience Section */}
              {d.experience && d.experience.length > 0 && (
                <section className="mb-5">
                  <h3 className="text-lg font-bold text-gray-900 mb-3 uppercase tracking-wide">WORK EXPERIENCE</h3>
                  <div className="space-y-4">
                    {d.experience.map((exp, i: number) => (
                      <div key={i} className="border-l-2 border-gray-300 pl-4 relative">
                        <div className="absolute -left-1.5 top-0 w-3 h-3 bg-gray-400 rounded-full"></div>
                        <div className="flex justify-between items-start mb-1">
                          <div>
                            <h4 className="font-bold text-gray-900 text-sm">{exp.company || "Company Name"}</h4>
                            <p className="text-gray-700 font-medium text-sm">{exp.role || "Role"}</p>
                          </div>
                          <div className="text-right text-xs text-gray-600 font-medium">
                            {[exp.start, exp.end].filter(Boolean).join(" - ").toUpperCase()}
                          </div>
                        </div>
                        {exp.bullets && exp.bullets.length > 0 && (
                          <ul className="space-y-0.5 text-xs text-gray-700">
                            {exp.bullets.map((bullet: string, j: number) => (
                              <li key={j} className="flex items-start gap-2">
                                <span className="text-gray-400 mt-1 w-1 h-1 bg-gray-400 rounded-full flex-shrink-0"></span>
                                <SafeHtmlSpan html={boldKeywords(bullet || '')} fallback={bullet || ''} />
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Projects Section */}
              {d.projects && d.projects.length > 0 && (
                <section>
                  <h3 className="text-lg font-bold text-gray-900 mb-3 uppercase tracking-wide">KEY PROJECTS</h3>
                  <div className="space-y-3">
                    {d.projects.map((project, i: number) => (
                      <div key={i} className="border-l-2 border-gray-300 pl-4 relative">
                        <div className="absolute -left-1.5 top-0 w-3 h-3 bg-gray-400 rounded-full"></div>
                        <h4 className="font-bold text-gray-900 mb-1 text-sm">{project.name}</h4>
                        {project.description && (
                          <p className="text-gray-600 text-xs mb-1">{project.description}</p>
                        )}
                        {project.bullets && project.bullets.length > 0 && (
                          <ul className="space-y-0.5 text-xs text-gray-700">
                            {project.bullets.map((bullet: string, j: number) => (
                              <li key={j} className="flex items-start gap-2">
                                <span className="text-gray-400 mt-1 w-1 h-1 bg-gray-400 rounded-full flex-shrink-0"></span>
                                <SafeHtmlSpan html={boldKeywords(bullet || '')} fallback={bullet || ''} />
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
          </div>
        )}
      </article>
    );
  }
);

ResumePreview.displayName = "ResumePreview";

export default ResumePreview;
