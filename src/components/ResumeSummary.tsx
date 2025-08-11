import React, { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { toast } from 'sonner';
import { extractTextFromPdf } from '@/lib/pdf';
import { useAppContext } from '@/context/AppContext';
import type { ProfileData, Project, PersonalProfile, LearningProfile, WorkExperience, Certification } from './ProfileForm';

// Types for Google Generative Language API response
type GeminiPart = { text?: string };
type GeminiContent = { parts?: GeminiPart[] };
type GeminiCandidate = { content?: GeminiContent };
type GeminiResponse = { candidates?: GeminiCandidate[] };

type ResumeSummaryProps = object;

type ParsedResume = {
  skills: string[];
  projects: string[];
  experienceSnippets: string[];
  summarySnippets: string[];
};

type AiParsedResume = {
  name?: string;
  title?: string;
  contact?: { email?: string; phone?: string; location?: string; links?: string[] };
  summary?: string;
  skills?: string[];
  experience?: { company?: string; role?: string; start?: string; end?: string; technologies?: string[]; bullets?: string[] }[];
  education?: { institution?: string; degree?: string; year?: string; details?: string }[];
  projects?: { name?: string; link?: string; role?: string; duration?: string; technologies?: string[]; outcomes?: string[]; description?: string; bullets?: string[] }[];
  certifications?: { name?: string; issuer?: string; date?: string; credentialId?: string; verificationUrl?: string }[];
  achievements?: string[];
};

type AiFileResult = { fileName: string; ai: AiParsedResume; profile: ProfileData };

type Provenance = {
  projects: Record<string, string[]>;
  skills: Record<string, string[]>;
  experience: Record<string, string[]>;
  education: Record<string, string[]>;
  certifications: Record<string, string[]>;
};

function uniqueCaseInsensitive(items: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of items) {
    const key = item.trim().toLowerCase();
    if (key && !seen.has(key)) {
      seen.add(key);
      result.push(item.trim());
    }
  }
  return result;
}

async function extractText(file: File): Promise<string> {
  const ext = file.name.split('.').pop()?.toLowerCase();
  try {
    if (ext === 'pdf') {
      return await extractTextFromPdf(file);
    }
    // Fallback: try reading as text (txt, md, etc.)
    return await file.text();
  } catch {
    return '';
  }
}

function parseResumeText(text: string): ParsedResume {
  const normalized = text.replace(/\r\n/g, '\n');

  // Skills: look for lines starting with Skills/Technical Skills and comma-separated values
  const skills: string[] = [];
  const skillsHeaderRegex = /^(?:skills|technical\s+skills)\s*[:-]?\s*(.+)$/gim;
  let skillsMatch: RegExpExecArray | null;
  while ((skillsMatch = skillsHeaderRegex.exec(normalized)) !== null) {
    const line = skillsMatch[1];
    line.split(/[,•\u2022|]/).forEach(s => skills.push(s.trim()));
  }
  // Also capture bullet lines under a Skills section
  const skillsSectionRegex = /(skills|technical\s+skills)\s*[\n\r]+([\s\S]*?)(?:\n\s*\n|\n[A-Z][A-Za-z\s]{2,}:)/i;
  const skillsSection = normalized.match(skillsSectionRegex)?.[2];
  if (skillsSection) {
    skillsSection.split('\n').forEach(line => {
      const m = line.match(/^[-*•\u2022]\s*(.+)$/);
      if (m) skills.push(m[1]);
    });
  }

  // Projects: detect section and capture bullet/numbered items or lines starting with Project:
  const projects: string[] = [];
  const projectsSectionRegex = /(projects?|project\s+experience)\s*[\n\r]+([\s\S]*?)(?:\n\s*\n|\n[A-Z][A-Za-z\s]{2,}:)/i;
  const projectsSection = normalized.match(projectsSectionRegex)?.[2] || normalized; // fallback to whole text for Project:
  projectsSection.split('\n').forEach(line => {
    const explicit = line.match(/(?:^|\s)Project\s*[:-]\s*(.+)/i)?.[1];
    if (explicit) {
      projects.push(explicit.trim());
      return;
    }
    const bullet = line.match(/^[-*•\u2022\d)]\s*(.+)$/);
    if (bullet) {
      // Use first phrase up to dash or colon as name heuristic
      const name = bullet[1].split(/[:\u2013\u2014-]/)[0].trim();
      if (name && name.length <= 120) projects.push(name);
    }
  });

  // Experience snippets: capture lines under Experience header or company-role patterns
  const experienceSnippets: string[] = [];
  const expSectionRegex = /(experience|professional\s+experience|work\s+history)\s*[\n\r]+([\s\S]*?)(?:\n\s*\n|\n[A-Z][A-Za-z\s]{2,}:)/i;
  const expSection = normalized.match(expSectionRegex)?.[2];
  if (expSection) {
    expSection.split('\n').forEach(line => {
      const cleaned = line.replace(/^[-*•\u2022]\s*/, '').trim();
      if (cleaned.length > 20) experienceSnippets.push(cleaned);
    });
  }

  // Summary snippets: capture from Summary/Professional Summary
  const summarySnippets: string[] = [];
  const summaryRegex = /(summary|professional\s+summary|profile)\s*[\n\r]+([\s\S]*?)(?:\n\s*\n|\n[A-Z][A-Za-z\s]{2,}:)/i;
  const summarySection = normalized.match(summaryRegex)?.[2];
  if (summarySection) {
    summarySection.split('\n').forEach(line => {
      const cleaned = line.replace(/^[-*•\u2022]\s*/, '').trim();
      if (cleaned) summarySnippets.push(cleaned);
    });
  }

  return {
    skills: uniqueCaseInsensitive(skills).slice(0, 200),
    projects: uniqueCaseInsensitive(projects).slice(0, 200),
    experienceSnippets: uniqueCaseInsensitive(experienceSnippets).slice(0, 400),
    summarySnippets: uniqueCaseInsensitive(summarySnippets).slice(0, 50),
  };
}

function mergeIntoProfile(existing: ProfileData | null, parsedList: ParsedResume[]): ProfileData {
  const defaultPersonal: PersonalProfile = existing?.personalProfile || {
    name: '',
    title: '',
    email: '',
    phone: '',
    location: '',
    linkedIn: '',
    portfolio: '',
    github: '',
    summary: '',
    careerObjectives: '',
    yearsOfExperience: 0,
  };
  const defaultLearning: LearningProfile = existing?.learningProfile || {
    currentlyLearning: [],
    readyToLearn: [],
    expertiseAreas: [],
    learningGoals: '',
    preferredLearningMethods: [],
  };

  const aggregatedSkills = uniqueCaseInsensitive([
    ...defaultLearning.expertiseAreas,
    ...parsedList.flatMap(p => p.skills),
  ]);

  const existingProjects = existing?.projects || [];
  const parsedProjects: Project[] = parsedList
    .flatMap(p => p.projects)
    .map((name, idx) => ({
      id: `${Date.now()}_${idx}_${name.slice(0, 16).replace(/\s+/g, '-')}`,
      name,
      description: '',
      role: '',
      duration: '',
      stakeholders: '',
      technologies: [],
      outcomes: [],
      clientFeedback: '',
    }));

  const dedupedProjectsMap = new Map<string, Project>();
  for (const proj of [...existingProjects, ...parsedProjects]) {
    const key = proj.name.trim().toLowerCase();
    if (!dedupedProjectsMap.has(key)) dedupedProjectsMap.set(key, proj);
  }

  const existingExperience: WorkExperience[] = existing?.workExperience || [];
  const parsedExperience: WorkExperience[] = parsedList.flatMap((p, idx) =>
    p.experienceSnippets.map((desc, j) => ({
      id: `${Date.now()}_${idx}_${j}`,
      company: '',
      role: '',
      startDate: '',
      endDate: '',
      description: desc,
      achievements: [],
      clientInteractions: '',
      technologiesUsed: [],
      projectsDelivered: [],
    }))
  );

  const merged: ProfileData = {
    personalProfile: {
      ...defaultPersonal,
      summary: defaultPersonal.summary || parsedList.flatMap(p => p.summarySnippets).join(' ').slice(0, 1000),
    },
    workExperience: [...existingExperience, ...parsedExperience].slice(0, 200),
    projects: Array.from(dedupedProjectsMap.values()).slice(0, 300),
    certifications: existing?.certifications || [],
    learningProfile: {
      ...defaultLearning,
      expertiseAreas: aggregatedSkills.slice(0, 300),
    },
    lastUpdated: new Date().toISOString(),
  };

  return merged;
}

function aiToProfile(ai: AiParsedResume): ProfileData {
  const personal: PersonalProfile = {
    name: ai.name || '',
    title: ai.title || '',
    email: ai.contact?.email || '',
    phone: ai.contact?.phone || '',
    location: ai.contact?.location || '',
    linkedIn: (ai.contact?.links || []).find(l => /linkedin/i.test(l || '')) || '',
    portfolio: (ai.contact?.links || []).find(l => /portfolio|personal|site|website/i.test(l || '')) || '',
    github: (ai.contact?.links || []).find(l => /github/i.test(l || '')) || '',
    summary: ai.summary || '',
    careerObjectives: '',
    yearsOfExperience: 0,
  };

  const projects: Project[] = (ai.projects || []).map((p, idx) => ({
    id: `${Date.now()}_${idx}_${(p.name || 'project').slice(0, 16).replace(/\s+/g, '-')}`,
    name: p.name || '',
    description: p.description || (p.bullets || []).join(' '),
    role: p.role || '',
    duration: p.duration || '',
    stakeholders: '',
    technologies: (p.technologies || []).filter(Boolean) as string[],
    outcomes: (p.outcomes && p.outcomes.length > 0 ? p.outcomes : (p.bullets || [])).filter(Boolean) as string[],
    clientFeedback: '',
  }));

  const workExperience: WorkExperience[] = (ai.experience || []).map((e, idx) => ({
    id: `${Date.now()}_${idx}`,
    company: e.company || '',
    role: e.role || '',
    startDate: e.start || '',
    endDate: e.end || '',
    description: (e.bullets || []).join(' '),
    achievements: (e.bullets || []).filter(Boolean) as string[],
    clientInteractions: '',
    technologiesUsed: (e.technologies || []).filter(Boolean) as string[],
    projectsDelivered: [],
  }));

  const certifications: Certification[] = (ai.certifications || []).map((c, idx) => ({
    id: `${Date.now()}_${idx}`,
    name: c.name || '',
    issuer: c.issuer || '',
    dateObtained: c.date || '',
    expiryDate: '',
    credentialId: c.credentialId || '',
    verificationUrl: c.verificationUrl || '',
  }));

  const learning: LearningProfile = {
    currentlyLearning: [],
    readyToLearn: [],
    expertiseAreas: uniqueCaseInsensitive(ai.skills || []),
    learningGoals: '',
    preferredLearningMethods: [],
  };

  const profile: ProfileData = {
    personalProfile: personal,
    workExperience,
    projects,
    certifications,
    learningProfile: learning,
    lastUpdated: new Date().toISOString(),
  };
  return profile;
}

function mergeProfiles(base: ProfileData | null, incoming: ProfileData[]): ProfileData {
  // Start from base or defaults
  const start: ProfileData = base || {
    personalProfile: {
      name: '', title: '', email: '', phone: '', location: '', linkedIn: '', portfolio: '', github: '', summary: '', careerObjectives: '', yearsOfExperience: 0,
    },
    workExperience: [],
    projects: [],
    certifications: [],
    learningProfile: { currentlyLearning: [], readyToLearn: [], expertiseAreas: [], learningGoals: '', preferredLearningMethods: [] },
    lastUpdated: new Date().toISOString(),
  };

  // Merge skills
  const expertiseAreas = uniqueCaseInsensitive([
    ...start.learningProfile.expertiseAreas,
    ...incoming.flatMap(p => p.learningProfile.expertiseAreas),
  ]);

  // Merge projects by name
  const projectMap = new Map<string, Project>();
  [...start.projects, ...incoming.flatMap(p => p.projects)].forEach(p => {
    const key = (p.name || '').trim().toLowerCase();
    if (key && !projectMap.has(key)) projectMap.set(key, p);
  });

  // Merge experience by description hash
  const expMap = new Map<string, WorkExperience>();
  [...start.workExperience, ...incoming.flatMap(p => p.workExperience)].forEach(e => {
    const key = (e.company + '|' + e.role + '|' + (e.description || '')).trim().toLowerCase();
    if (!expMap.has(key)) expMap.set(key, e);
  });

  // Merge certifications by name+issuer
  const certMap = new Map<string, Certification>();
  [...start.certifications, ...incoming.flatMap(p => p.certifications)].forEach(c => {
    const key = (c.name + '|' + c.issuer).trim().toLowerCase();
    if (!certMap.has(key)) certMap.set(key, c);
  });

  const merged: ProfileData = {
    personalProfile: {
      ...start.personalProfile,
      summary: start.personalProfile.summary || incoming.map(p => p.personalProfile.summary).filter(Boolean).join(' ').slice(0, 1000),
    },
    workExperience: Array.from(expMap.values()).slice(0, 300),
    projects: Array.from(projectMap.values()).slice(0, 400),
    certifications: Array.from(certMap.values()).slice(0, 200),
    learningProfile: { ...start.learningProfile, expertiseAreas },
    lastUpdated: new Date().toISOString(),
  };

  return merged;
}

function downloadJson(filename: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function sanitizeAndParseJson(content: string): unknown | null {
  // Normalize common markdown fences and whitespace
  let text = content.trim();
  // If the response starts with a code fence, strip it safely
  if (/^```/m.test(text)) {
    text = text.replace(/^```[a-zA-Z]*\s*\n?/m, '').replace(/\n?```\s*$/m, '').trim();
  }
  // Also remove inline fenced json mentions
  text = text.replace(/```json/gi, '').replace(/```/g, '');

  const fixTrailingCommas = (s: string): string => s.replace(/,\s*([}\]])/g, '$1');

  const extractBalanced = (s: string): string | null => {
    const start = s.indexOf('{');
    if (start === -1) return null;
    let depth = 0;
    let inStr = false;
    let prev = '';
    let endIndex = -1;
    for (let i = start; i < s.length; i++) {
      const ch = s[i];
      if (inStr) {
        if (ch === '"' && prev !== '\\') inStr = false;
        prev = ch;
        continue;
      }
      if (ch === '"') {
        inStr = true;
      } else if (ch === '{') {
        depth += 1;
      } else if (ch === '}') {
        depth -= 1;
        if (depth === 0) { endIndex = i; break; }
      }
      prev = ch;
    }
    if (endIndex !== -1) return s.slice(start, endIndex + 1);
    return null;
  };

  const tryParse = (txt: string): unknown | null => {
    try {
      return JSON.parse(fixTrailingCommas(txt));
    } catch {
      return null;
    }
  };

  const direct = tryParse(text);
  if (direct) return direct;

  const balanced = extractBalanced(text);
  if (balanced) {
    const parsed = tryParse(balanced);
    if (parsed) return parsed;
  }

  const match = text.match(/\{[\s\S]*\}/);
  if (match) {
    const parsed = tryParse(match[0]);
    if (parsed) return parsed;
  }
  return null;
}

function normKey(v: string | undefined): string {
  return (v || '').trim().toLowerCase();
}

function buildProvenance(fileResults: AiFileResult[]): Provenance {
  const p: Provenance = { projects: {}, skills: {}, experience: {}, education: {}, certifications: {} };
  for (const fr of fileResults) {
    const src = fr.fileName;
    // Projects
    (fr.ai.projects || []).forEach(pr => {
      const k = normKey(pr.name);
      if (!k) return;
      if (!p.projects[k]) p.projects[k] = [];
      if (!p.projects[k].includes(src)) p.projects[k].push(src);
    });
    // Skills
    (fr.ai.skills || []).forEach(sk => {
      const k = normKey(sk);
      if (!k) return;
      if (!p.skills[k]) p.skills[k] = [];
      if (!p.skills[k].includes(src)) p.skills[k].push(src);
    });
    // Experience (company + role preferred)
    (fr.ai.experience || []).forEach(ex => {
      const tag = ex.role || ex.company || (ex.bullets || [])[0] || '';
      const k = normKey(tag);
      if (!k) return;
      if (!p.experience[k]) p.experience[k] = [];
      if (!p.experience[k].includes(src)) p.experience[k].push(src);
    });
    // Education
    (fr.ai.education || []).forEach(ed => {
      const label = `${ed.degree || ''} ${ed.institution || ''}`.trim();
      const k = normKey(label);
      if (!k) return;
      if (!p.education[k]) p.education[k] = [];
      if (!p.education[k].includes(src)) p.education[k].push(src);
    });
    // Certifications
    (fr.ai.certifications || []).forEach(c => {
      const label = `${c.name || ''} ${c.issuer || ''}`.trim();
      const k = normKey(label);
      if (!k) return;
      if (!p.certifications[k]) p.certifications[k] = [];
      if (!p.certifications[k].includes(src)) p.certifications[k].push(src);
    });
  }
  return p;
}

function SourceBadges({ sources }: { sources: string[] }) {
  if (!sources || sources.length === 0) return null;
  const shown = sources.slice(0, 2);
  const more = sources.length - shown.length;
  return (
    <span className="ml-2 inline-flex flex-wrap gap-1 align-middle">
      {shown.map((s) => (
        <Badge key={s} variant="secondary" className="text-[10px]">{s}</Badge>
      ))}
      {more > 0 && <Badge className="text-[10px]">+{more} more</Badge>}
    </span>
  );
}

const ResumeSummary: React.FC<ResumeSummaryProps> = () => {
  const [files, setFiles] = useState<File[]>([]);
  const [parsedResumes, setParsedResumes] = useState<ParsedResume[] | null>(null);
  const [processing, setProcessing] = useState(false);
  const [aiProcessing, setAiProcessing] = useState(false);
  const [aiMergedProfile, setAiMergedProfile] = useState<ProfileData | null>(null);
  const { profileData, setProfileData, apiKey } = useAppContext();
  const [aiFileResults, setAiFileResults] = useState<AiFileResult[] | null>(null);
  const [provenance, setProvenance] = useState<Provenance | null>(null);
  const [lastAiError, setLastAiError] = useState<string | null>(null);

  const totals = useMemo(() => {
    if (aiMergedProfile) {
      return {
        projects: aiMergedProfile.projects.length,
        skills: aiMergedProfile.learningProfile.expertiseAreas.length,
        experience: aiMergedProfile.workExperience.length,
      };
    }
    if (!parsedResumes) return { projects: 0, skills: 0, experience: 0 };
    const projects = uniqueCaseInsensitive(parsedResumes.flatMap(p => p.projects)).length;
    const skills = uniqueCaseInsensitive(parsedResumes.flatMap(p => p.skills)).length;
    const experience = uniqueCaseInsensitive(parsedResumes.flatMap(p => p.experienceSnippets)).length;
    return { projects, skills, experience };
  }, [parsedResumes, aiMergedProfile]);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files) {
      const incoming = Array.from(event.target.files);
      setFiles(prev => [...prev, ...incoming]);
    }
  };

  const clearAll = () => {
    setFiles([]);
    setParsedResumes(null);
    setAiMergedProfile(null);
    setAiFileResults(null);
    setProvenance(null);
  };

  const processFiles = async () => {
    if (files.length === 0) {
      toast.info('Please upload at least one resume.');
      return;
    }
    setProcessing(true);
    try {
      const texts = await Promise.all(files.map(f => extractText(f)));
      const parsed = texts.map(t => parseResumeText(t));
      setParsedResumes(parsed);
      toast.success('Resumes processed (heuristic parsing)');
    } catch (e) {
      console.error(e);
      toast.error('Failed to process resumes');
    } finally {
      setProcessing(false);
    }
  };

  async function callGeminiForResume(text: string): Promise<AiParsedResume | null> {
    const hasKey = apiKey && apiKey.trim().length > 10;
    if (!hasKey) {
      toast.info('Add your Gemini API key in Settings tab.');
      return null;
    }

    // Reduce input length to avoid API limits. Keep beginning and end for coverage.
    const MAX_CHARS = 40000;
    const trimmed = text.length > MAX_CHARS
      ? (text.slice(0, Math.floor(MAX_CHARS / 2)) + '\n...\n' + text.slice(-Math.floor(MAX_CHARS / 2)))
      : text;

    const prompt = `
 You are an expert resume parser. From the provided resume text, extract ONLY a single valid JSON object following the schema below.  
 Do NOT include markdown, comments, code fences, or extra text — output must be pure JSON only.  
 Do NOT create or guess data that is not explicitly present in the resume.
 
 Schema (use exact keys and order):
 {
   "name": "",
   "title": "",
   "contact": { "email": "", "phone": "", "location": "", "links": [""] },
   "summary": "",
   "skills": [""],
   "experience": [
     { "company": "", "role": "", "start": "", "end": "", "technologies": [""], "bullets": [""] }
   ],
   "education": [
     { "institution": "", "degree": "", "year": "", "details": "" }
   ],
   "projects": [
     { "name": "", "link": "", "role": "", "duration": "", "technologies": [""], "outcomes": [""], "description": "", "bullets": [""] }
   ],
   "certifications": [
     { "name": "", "issuer": "", "date": "", "credentialId": "", "verificationUrl": "" }
   ],
   "achievements": [""]
 }
 
 Rules:
 - If a value is unknown or not present, use an empty string "" for text fields or an empty array [] for list fields.
 - Preserve the exact wording from the resume where possible.
 - Keep bullet points as concise statements, without rewording unnecessarily.
 - Include relevant technologies in the "technologies" array for both experience and projects, when present.
 - Output exactly one JSON object — no explanations or formatting outside of it.
 
 Resume Text:
 ${trimmed}
 `;
 
     try {
       const resp = await fetch(`https://generativelanguage.googleapis.com/v1/models/gemini-1.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
         {
           method: 'POST',
           headers: { 'Content-Type': 'application/json' },
           body: JSON.stringify({
             contents: [ { role: 'user', parts: [{ text: prompt }] } ],
             generationConfig: { temperature: 0.1, topP: 0.9, maxOutputTokens: 4096 },
           }),
         }
       );
       if (!resp.ok) {
         const txt = await resp.text();
         throw new Error(`AI request failed (${resp.status}): ${txt}`);
       }
       const gen = (await resp.json()) as GeminiResponse;
       const content: string = (gen?.candidates?.[0]?.content?.parts || [])
         .map((p: GeminiPart) => p?.text || '')
         .join('\n');
       const parsed = sanitizeAndParseJson(content);
       if (!parsed) throw new Error('Unexpected AI response format');
       return parsed as AiParsedResume;
     } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      console.error('AI parse error:', message);
      setLastAiError(message);
      // One retry with more aggressive trimming if response too large or format issues
      try {
        const retryText = trimmed.slice(0, Math.min(trimmed.length, 25000));
        const retryPrompt = prompt.replace(trimmed, retryText);
        const resp2 = await fetch(`https://generativelanguage.googleapis.com/v1/models/gemini-1.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [ { role: 'user', parts: [{ text: retryPrompt }] } ],
              generationConfig: { temperature: 0.1, topP: 0.9, maxOutputTokens: 4096 },
            }),
          }
        );
        if (!resp2.ok) {
          const txt2 = await resp2.text();
          throw new Error(`Retry failed (${resp2.status}): ${txt2}`);
        }
        const gen2 = (await resp2.json()) as GeminiResponse;
        const content2: string = (gen2?.candidates?.[0]?.content?.parts || []).map((p: GeminiPart) => p?.text || '').join('\n');
        const parsed2 = sanitizeAndParseJson(content2);
        if (!parsed2) throw new Error('Retry returned unexpected format');
        return parsed2 as AiParsedResume;
      } catch (e2) {
        const msg2 = e2 instanceof Error ? e2.message : String(e2);
        console.error('AI retry error:', msg2);
        setLastAiError(msg2);
        return null;
      }
    }
  }

  const aiParseFiles = async () => {
    if (files.length === 0) {
      toast.info('Please upload at least one resume.');
      return;
    }
    setAiProcessing(true);
    try {
      const texts = await Promise.all(files.map(f => extractText(f)));
      const fileResults: AiFileResult[] = [];
      for (let i = 0; i < texts.length; i++) {
        const r = await callGeminiForResume(texts[i]);
        if (r) fileResults.push({ fileName: files[i].name, ai: r, profile: aiToProfile(r) });
      }
      if (fileResults.length === 0) {
        toast.error(`AI parsing failed for all resumes${lastAiError ? `: ${lastAiError}` : ''}`);
        return;
      }
      const profiles = fileResults.map(fr => fr.profile);
      const merged = mergeProfiles(profileData, profiles);
      setAiFileResults(fileResults);
      setProvenance(buildProvenance(fileResults));
      setAiMergedProfile(merged);
      toast.success('AI parsing complete. Consolidated profile ready.');
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      console.error('AI parse flow error:', message);
      toast.error(`AI parsing failed: ${message}`);
    } finally {
      setAiProcessing(false);
    }
  };

  const saveToProfile = () => {
    let toSave: ProfileData | null = null;
    if (aiMergedProfile) toSave = aiMergedProfile;
    else if (parsedResumes) toSave = mergeIntoProfile(profileData, parsedResumes);
    if (!toSave) {
      toast.info('Nothing to save yet. Process or AI-parse resumes first.');
      return;
    }
    localStorage.setItem('user_profile', JSON.stringify(toSave));
    setProfileData(toSave);
    toast.success('Consolidated data saved to profile');
  };

  const downloadProfileJson = () => {
    let toDownload: ProfileData | null = null;
    if (aiMergedProfile) toDownload = aiMergedProfile;
    else if (parsedResumes) toDownload = mergeIntoProfile(profileData, parsedResumes);
    if (!toDownload) {
      toast.info('Nothing to download. Process or AI-parse resumes first.');
      return;
    }
    downloadJson('profileData.json', toDownload);
  };

  const consolidatedProjects = useMemo(() => {
    if (aiMergedProfile) return aiMergedProfile.projects.map(p => p.name).filter(Boolean);
    if (!parsedResumes) return [] as string[];
    return uniqueCaseInsensitive(parsedResumes.flatMap(p => p.projects));
  }, [parsedResumes, aiMergedProfile]);

  const consolidatedSkills = useMemo(() => {
    if (aiMergedProfile) return aiMergedProfile.learningProfile.expertiseAreas;
    if (!parsedResumes) return [] as string[];
    return uniqueCaseInsensitive(parsedResumes.flatMap(p => p.skills));
  }, [parsedResumes, aiMergedProfile]);

  const consolidatedExperience = useMemo(() => {
    if (aiMergedProfile) return aiMergedProfile.workExperience.map(e => e.description).filter(Boolean);
    if (!parsedResumes) return [] as string[];
    return uniqueCaseInsensitive(parsedResumes.flatMap(p => p.experienceSnippets));
  }, [parsedResumes, aiMergedProfile]);

  const consolidatedEducation = useMemo(() => {
    if (!aiFileResults) return [] as { label: string; year?: string; sources: string[] }[];
    const map = new Map<string, { label: string; year?: string; sources: Set<string> }>();
    aiFileResults.forEach(fr => {
      (fr.ai.education || []).forEach(ed => {
        const label = `${ed.degree || ''}${ed.degree && ed.institution ? ' - ' : ''}${ed.institution || ''}`.trim();
        const key = normKey(label);
        if (!key) return;
        const ent = map.get(key) || { label, year: ed.year, sources: new Set<string>() };
        ent.sources.add(fr.fileName);
        map.set(key, ent);
      });
    });
    return Array.from(map.values()).map(v => ({ label: v.label, year: v.year, sources: Array.from(v.sources) }));
  }, [aiFileResults]);

  const consolidatedCerts = useMemo(() => {
    if (!aiFileResults) return [] as { label: string; date?: string; sources: string[] }[];
    const map = new Map<string, { label: string; date?: string; sources: Set<string> }>();
    aiFileResults.forEach(fr => {
      (fr.ai.certifications || []).forEach(c => {
        const label = `${c.name || ''}${c.name && c.issuer ? ' - ' : ''}${c.issuer || ''}`.trim();
        const key = normKey(label);
        if (!key) return;
        const ent = map.get(key) || { label, date: c.date, sources: new Set<string>() };
        ent.sources.add(fr.fileName);
        map.set(key, ent);
      });
    });
    return Array.from(map.values()).map(v => ({ label: v.label, date: v.date, sources: Array.from(v.sources) }));
  }, [aiFileResults]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Resume Summary</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid w-full gap-2 sm:max-w-md">
          <Label htmlFor="resume">Upload Resumes (PDF or TXT)</Label>
          <Input id="resume" type="file" accept=".pdf,.txt,.md,.text" multiple onChange={handleFileChange} />
          <div className="text-sm text-muted-foreground">Selected: {files.length}</div>
          <div className="flex flex-wrap gap-2">
            {files.slice(0, 6).map((f, i) => (
              <Badge key={`${f.name}_${i}`} variant="secondary">{f.name}</Badge>
            ))}
            {files.length > 6 && <Badge>+{files.length - 6} more</Badge>}
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <Button onClick={processFiles} disabled={processing || files.length === 0}>
            {processing ? 'Processing…' : 'Process Resumes'}
          </Button>
          <Button onClick={aiParseFiles} disabled={aiProcessing || files.length === 0}>
            {aiProcessing ? 'AI Parsing…' : 'AI Parse Resumes'}
          </Button>
          <Button variant="outline" onClick={clearAll} disabled={(processing || aiProcessing) && !parsedResumes && !aiMergedProfile}>Clear</Button>
          <Button variant="outline" onClick={saveToProfile} disabled={!parsedResumes && !aiMergedProfile}>Save to Profile</Button>
          <Button variant="hero" onClick={downloadProfileJson} disabled={!parsedResumes && !aiMergedProfile}>Download profileData.json</Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Projects</CardTitle>
            </CardHeader>
            <CardContent className="text-3xl font-semibold">{totals.projects}</CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Skills</CardTitle>
            </CardHeader>
            <CardContent className="text-3xl font-semibold">{totals.skills}</CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Experience Snippets</CardTitle>
            </CardHeader>
            <CardContent className="text-3xl font-semibold">{totals.experience}</CardContent>
          </Card>
        </div>

        {aiMergedProfile?.personalProfile.summary && (
          <div className="space-y-2">
            <h3 className="text-lg font-semibold">Summary</h3>
            <p className="text-sm leading-6 text-muted-foreground">{aiMergedProfile.personalProfile.summary}</p>
          </div>
        )}

        {aiMergedProfile && (
          <div className="space-y-3">
            <h3 className="text-lg font-semibold">Personal Profile</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
              <div><span className="font-medium">Name:</span> {aiMergedProfile.personalProfile.name}</div>
              <div><span className="font-medium">Title:</span> {aiMergedProfile.personalProfile.title}</div>
              <div><span className="font-medium">Email:</span> {aiMergedProfile.personalProfile.email}</div>
              <div><span className="font-medium">Phone:</span> {aiMergedProfile.personalProfile.phone}</div>
              <div><span className="font-medium">Location:</span> {aiMergedProfile.personalProfile.location}</div>
              <div><span className="font-medium">LinkedIn:</span> {aiMergedProfile.personalProfile.linkedIn}</div>
              <div><span className="font-medium">Portfolio:</span> {aiMergedProfile.personalProfile.portfolio}</div>
              <div><span className="font-medium">GitHub:</span> {aiMergedProfile.personalProfile.github}</div>
            </div>
          </div>
        )}

        <div className="space-y-4">
          <h3 className="text-lg font-semibold">Projects</h3>
          {aiMergedProfile ? (
            <div className="space-y-4">
              {aiMergedProfile.projects.map((proj, idx) => (
                <div key={`${proj.name || 'proj'}_${idx}`} className="border rounded-md p-3 text-sm">
                  <div className="font-medium">
                    {proj.name || 'Untitled Project'}
                    <SourceBadges sources={provenance?.projects[normKey(proj.name || '')] || []} />
                  </div>
                  {(proj.role || proj.duration) && (
                    <div className="text-muted-foreground mt-1">
                      {proj.role && <span>Role: {proj.role}</span>}
                      {proj.role && proj.duration && <span> • </span>}
                      {proj.duration && <span>Duration: {proj.duration}</span>}
                    </div>
                  )}
                  {proj.technologies && proj.technologies.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {proj.technologies.map((t, i2) => (
                        <Badge key={`${t}_${i2}`} variant="secondary">{t}</Badge>
                      ))}
                    </div>
                  )}
                  {proj.outcomes && proj.outcomes.length > 0 && (
                    <ul className="list-disc pl-5 mt-2 space-y-1">
                      {proj.outcomes.map((o, i3) => (
                        <li key={`${o}_${i3}`}>{o}</li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {consolidatedProjects.map((p, i) => (
                <div key={`${p}_${i}`} className="text-sm">
                  <span>{p}</span>
                  <SourceBadges sources={provenance?.projects[normKey(p)] || []} />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-4">
          <h3 className="text-lg font-semibold">Consolidated Skills</h3>
          <div className="flex flex-wrap gap-2">
            {consolidatedSkills.map((s, i) => {
              const srcs = provenance?.skills[normKey(s)] || [];
              return (
                <Badge key={`${s}_${i}`} variant="secondary">
                  {s}
                  {srcs.length > 0 && <span className="ml-1 text-[10px] opacity-80">({srcs.length})</span>}
                </Badge>
              );
            })}
          </div>
        </div>

        {aiMergedProfile && aiMergedProfile.workExperience.length > 0 && (
          <div className="space-y-3">
            <h3 className="text-lg font-semibold">Work Experience</h3>
            <div className="space-y-4">
              {aiMergedProfile.workExperience.map((exp, idx) => (
                <div key={`${exp.company || 'exp'}_${idx}`} className="border rounded-md p-3 text-sm">
                  <div className="font-medium">
                    {exp.role || 'Role'} {exp.company && <span className="text-muted-foreground">@ {exp.company}</span>}
                    <SourceBadges sources={provenance?.experience[normKey(exp.role || exp.company || exp.description || '')] || []} />
                  </div>
                  {(exp.startDate || exp.endDate) && (
                    <div className="text-muted-foreground mt-1">
                      {exp.startDate || '—'} - {exp.endDate || 'Present'}
                    </div>
                  )}
                  {exp.technologiesUsed && exp.technologiesUsed.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {exp.technologiesUsed.map((t, i2) => (
                        <Badge key={`${t}_${i2}`} variant="secondary">{t}</Badge>
                      ))}
                    </div>
                  )}
                  {exp.achievements && exp.achievements.length > 0 && (
                    <ul className="list-disc pl-5 mt-2 space-y-1">
                      {exp.achievements.map((b, i3) => (
                        <li key={`${b}_${i3}`}>{b}</li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {consolidatedEducation.length > 0 && (
          <div className="space-y-2">
            <h3 className="text-lg font-semibold">Education</h3>
            <ul className="list-disc pl-6 space-y-2">
              {consolidatedEducation.map((ed, idx) => (
                <li key={`${ed.label}_${idx}`} className="text-sm">
                  <span>{ed.label}</span>
                  {ed.year && <span className="ml-2 text-muted-foreground">({ed.year})</span>}
                  <SourceBadges sources={ed.sources} />
                </li>
              ))}
            </ul>
          </div>
        )}

        {consolidatedCerts.length > 0 && (
          <div className="space-y-2">
            <h3 className="text-lg font-semibold">Certifications</h3>
            <ul className="list-disc pl-6 space-y-2">
              {consolidatedCerts.map((c, idx) => (
                <li key={`${c.label}_${idx}`} className="text-sm">
                  <span>{c.label}</span>
                  {c.date && <span className="ml-2 text-muted-foreground">({c.date})</span>}
                  <SourceBadges sources={c.sources} />
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default ResumeSummary;
