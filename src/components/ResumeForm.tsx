import { useRef, useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { ResumePreview, type ResumeData } from "./ResumePreview";
import { useReactToPrint } from "react-to-print";
import { FileText, Settings } from "lucide-react";
import Hero from "@/components/resume/Hero";
import JDInput from "@/components/resume/JDInput";
import ResumeSourceInput from "@/components/resume/ResumeSourceInput";
import TargetingInputs from "@/components/resume/TargetingInputs";
import { useAppContext } from "@/context/AppContext";
import { Textarea } from "@/components/ui/textarea";

// Types for Google Generative Language API response
type GeminiPart = { text?: string };
type GeminiContent = { parts?: GeminiPart[] };
type GeminiCandidate = { content?: GeminiContent };
type GeminiResponse = { candidates?: GeminiCandidate[] };

// Removed profile normalization and file helpers from this component to keep it lean

export default function ResumeForm() {
  const {
    jdText, setJdText,
    resumeText, setResumeText,
    role, setRole,
    company, setCompany,
    apiKey, setApiKey,
    loading, setLoading,
    data, setData,
    profileData,
    canGenerate,
    setProfileData,
  } = useAppContext();
  const [activeTab, setActiveTab] = useState("resume");
  const [markdownOutput, setMarkdownOutput] = useState("");
  const [mdLoading, setMdLoading] = useState(false);

  // Folder selection removed per request to revert bulk import in the form

  const printRef = useRef<HTMLDivElement>(null);
  const handlePrint = useReactToPrint({ content: () => printRef.current });

  // Markdown print support
  const mdPrintRef = useRef<HTMLDivElement>(null);
  const handleMdPrint = useReactToPrint({ content: () => mdPrintRef.current, documentTitle: "tailored-resume" });
  // Bulk import functionality moved out of ResumeForm

  // Upload handlers are moved into subcomponents JDInput and ResumeSourceInput

  // Lightweight markdown → HTML (headings, bold/italic, lists, inline code, links)
  function markdownToHtml(md: string): string {
    let html = md;
    html = html.replace(/\r\n/g, "\n");
    // Escape HTML
    html = html.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    // Code blocks (```)
    html = html.replace(/```([\s\S]*?)```/g, (m, p1) => `<pre><code>${p1}</code></pre>`);
    // Inline code `code`
    html = html.replace(/`([^`]+)`/g, '<code>$1</code>');
    // Headings
    html = html.replace(/^###\s+(.*)$/gm, '<h3>$1</h3>');
    html = html.replace(/^##\s+(.*)$/gm, '<h2>$1</h2>');
    html = html.replace(/^#\s+(.*)$/gm, '<h1>$1</h1>');
    // Bold and italic
    html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    html = html.replace(/\*([^*]+)\*/g, '<em>$1</em>');
    html = html.replace(/_([^_]+)_/g, '<em>$1</em>');
    // Links [text](url)
    html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
    // Lists
    // Convert list items to <li>
    html = html.replace(/^\s*[-*]\s+(.+)$/gm, '<li>$1</li>');
    html = html.replace(/^\s*\d+\.\s+(.+)$/gm, '<li>$1</li>');
    // Wrap consecutive <li> in <ul> or <ol>
    html = html.replace(/(<li>.*?<\/li>)(\n<li>.*?<\/li>)+/gs, match => `<ul>${match}</ul>`);
    // Paragraphs: wrap remaining text lines into <p>
    const lines = html.split(/\n{2,}/).map(block => {
      if (/^\s*<h\d|^\s*<ul>|^\s*<ol>|^\s*<pre>|^\s*<p>|^\s*<table>|^\s*<blockquote>|^\s*<li>/.test(block.trim())) return block;
      const trimmed = block.trim();
      return trimmed ? `<p>${trimmed.replace(/\n/g, '<br/>')}</p>` : '';
    });
    html = lines.join("\n");
    return html;
  }

  async function generate() {
    if (!canGenerate) {
      if (jdText.trim().length <= 30) {
        toast.info("Please paste a longer job description (at least ~30 chars).");
      } else if (apiKey.trim().length <= 10) {
        toast.info("Add your Gemini API key in Settings.");
      }
      return;
    }
    setLoading(true);
    try {
      // Build comprehensive profile context
      const profileContext = profileData ? `
      📋 **COMPREHENSIVE PROFILE DATA**:
      
      **Personal Information:**
      - Name: ${profileData.personalProfile.name}
      - Title: ${profileData.personalProfile.title}
      - Email: ${profileData.personalProfile.email}
      - Phone: ${profileData.personalProfile.phone}
      - Location: ${profileData.personalProfile.location}
      - LinkedIn: ${profileData.personalProfile.linkedIn}
      - Portfolio: ${profileData.personalProfile.portfolio}
      - GitHub: ${profileData.personalProfile.github}
      - Years of Experience: ${profileData.personalProfile.yearsOfExperience}
      - Professional Summary: ${profileData.personalProfile.summary}
      - Career Objectives: ${profileData.personalProfile.careerObjectives}
      
      **Work Experience:**
      ${profileData.workExperience.map(exp => `
      - ${exp.role} at ${exp.company} (${exp.startDate} - ${exp.endDate})
        Description: ${exp.description}
        Client Interactions: ${exp.clientInteractions}
        Technologies: ${exp.technologiesUsed.join(', ')}
        Projects Delivered: ${exp.projectsDelivered.join(', ')}
        Achievements: ${exp.achievements.join(', ')}`).join('')}
      
      **Projects Delivered:**
      ${profileData.projects.map(project => `
      - ${project.name} (${project.duration})
        Role: ${project.role}
        Description: ${project.description}
        Stakeholders: ${project.stakeholders}
        Technologies: ${project.technologies.join(', ')}
        Outcomes: ${project.outcomes.join(', ')}
        Client Feedback: ${project.clientFeedback}`).join('')}
      
      **Certifications:**
      ${profileData.certifications.map(cert => `
      - ${cert.name} by ${cert.issuer} (${cert.dateObtained})
        Credential ID: ${cert.credentialId}
        Verification: ${cert.verificationUrl}`).join('')}
      
      **Learning Profile:**
      - Areas of Expertise: ${profileData.learningProfile.expertiseAreas.join(', ')}
      - Currently Learning: ${profileData.learningProfile.currentlyLearning.join(', ')}
      - Ready to Learn: ${profileData.learningProfile.readyToLearn.join(', ')}
      - Learning Goals: ${profileData.learningProfile.learningGoals}
      ` : '';

const prompt = `\nYou are a senior resume strategist and elite prompt engineer with a track record of getting candidates past ATS and into interviews. Create a single, strictly valid JSON resume tailored PRIMARILY to the job description and company. Use the profile only to support and verify facts; exclude profile details that are not relevant to the JD. Do not include any text outside of the JSON.\n\nStrict output rules:\n- Output MUST be a single, strictly valid JSON object with no trailing commas.\n- Respond with ONLY the JSON object: no prose, no markdown, no code fences.\n- Quote all keys and string values. If unknown, use an empty string or empty array.\n- Do not fabricate employers, skills, dates, degrees, or metrics.\n\nPrimary objectives (in order):\n1) Fit the JD and target company: mirror terminology, highlight exact requirements, and focus on directly relevant skills and achievements.\n2) Maintain factual consistency with the provided profile/resume; use only verifiable items from the profile.\n3) Maximize recruiter skimmability and ATS scoring.\n\nHumanized writing guidance (avoid AI-detector tells):\n- Vary sentence length and structure; avoid generic filler and cliches (e.g., "results-driven", "synergy", "passionate", "leverage").\n- Use concrete nouns, specific domain terms from the JD, and measurable impacts where truly supported.\n- Avoid repetitive phrasing across bullets; rotate action verbs naturally.\n- Keep readability ~7th–9th grade.\n\nHard length caps (strict):\n- skills: max 15 items (prioritize JD keywords).\n- experience: include only the most relevant roles; 4–6 bullets per role.\n- projects: 1–2 highly relevant projects, 2–4 bullets each.\n- certifications: up to 3 relevant items.\n- achievements: 3–5 concise items.\n- summary: 2–4 concise sentences.\n\nProfile sections to leverage (synthesize; JD-first, profile-supported):\n- Personal Profile: name, title, contact, summary, career objectives.\n- Work Experience: roles, dates, achievements, client interactions, technologies used, projects delivered.\n- Projects: role, scope, stakeholders, technologies, outcomes, client feedback.\n- Certifications: include only relevant ones.\n- Learning Profile: areas of expertise (skills), currently learning.\n\nStrong guidance:\n- Skills: derive from JD and verified profile technologies; every skill listed must appear in experience/projects/achievements with a practical example.\n- Experience bullets: quantify with credible metrics (%, time saved, latency, users) that are consistent with the profile. Present tense for current role, past tense otherwise.\n- Projects: pick 1–2 most relevant to the JD; show problem → action → impact and tools used.\n- Summary: explicitly mention target role/company, core strengths tied to JD, and proof points.\n- Ordering: prioritize relevance to the JD over strict chronology when helpful.\n- Explicitly highlight leadership/mentorship if supported by the profile.\n- Include cross-device/platform, SEO, accessibility (WCAG) only if supported or implied by profile or JD.\n- Mention collaboration with design/IA/backend teams when applicable to the JD.\n- Include build tools/automation and TDD only if verifiable from the profile or resume.\n\nOutput schema (exact keys required):\n{\n  "name": "",\n  "title": "",\n  "contact": { "email": "", "phone": "", "location": "", "links": [""] },\n  "summary": "",\n  "skills": [""],\n  "experience": [ { "company": "", "role": "", "start": "", "end": "", "bullets": [""] } ],\n  "education": [ { "institution": "", "degree": "", "year": "", "details": "" } ],\n  "projects": [ { "name": "", "link": "", "description": "", "bullets": [""] } ],\n  "certifications": [ { "name": "", "issuer": "", "date": "", "credentialId": "", "verificationUrl": "" } ],\n  "achievements": [""]\n}\n\nData Provided:\n- Job Description: ${jdText}\n- Profile Data (reference only; include only relevant verified details): ${profileContext}\n- Current Resume (optional): ${resumeText || "(none provided)"}\n- Target Role: ${role || "(infer from JD)"}\n- Target Company: ${company || "(infer from JD)"}\n\nRespond with only the JSON object. No markdown, no preambles, no explanations.`;

      const resp = await fetch(`https://generativelanguage.googleapis.com/v1/models/gemini-1.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [
              {
                role: "user",
                parts: [{ text: prompt }],
              },
            ],
            generationConfig: {
              temperature: 0.2,
              topP: 0.9,
              maxOutputTokens: 4096,
            },
          }),
        }
      );

      if (!resp.ok) {
        const txt = await resp.text();
        throw new Error(`AI request failed: ${resp.status} ${txt}`);
      }

      const gen = (await resp.json()) as GeminiResponse;
      const content: string = (gen?.candidates?.[0]?.content?.parts || [])
        .map((p: GeminiPart) => p?.text || "")
        .join("\n");

      // Harden parsing: strip code fences and fix common trailing-comma issues
      const withoutFences = content.replace(/```json/gi, "").replace(/```/g, "");
      const sanitizedPrimary = withoutFences.replace(/,\s*([}\]])/g, "$1");

      function extractBalancedJson(input: string): string | null {
        const start = input.indexOf("{");
        if (start === -1) return null;
        let depth = 0;
        for (let i = start; i < input.length; i++) {
          const ch = input[i];
          if (ch === "{") depth += 1;
          else if (ch === "}") {
            depth -= 1;
            if (depth === 0) {
              return input.slice(start, i + 1);
            }
          }
        }
        return null;
      }

      let parsed: ResumeData | null = null;
      try {
        parsed = JSON.parse(sanitizedPrimary);
      } catch {
        const balanced = extractBalancedJson(withoutFences);
        if (balanced) {
          const sanitizedBalanced = balanced.replace(/,\s*([}\]])/g, "$1");
          try {
            parsed = JSON.parse(sanitizedBalanced);
          } catch {
            parsed = null;
          }
        }
      }
      if (!parsed) throw new Error("AI returned an unexpected format. Try again.");

      setData(parsed);
      toast.success("Tailored resume generated!");
    } catch (e) {
      console.error(e);
      const message = e instanceof Error ? e.message : String(e);
      toast.error(message || "Failed to generate resume");
    } finally {
      setLoading(false);
    }
  }

  async function generateMarkdown() {
    if (jdText.trim().length <= 30) {
      toast.info("Please paste a longer job description (at least ~30 chars).");
      return;
    }
    if (apiKey.trim().length <= 10) {
      toast.info("Add your Gemini API key in Settings.");
      return;
    }
    setMdLoading(true);
    try {
      const profileContext = profileData ? `\nPersonal Profile (for reference):\nName: ${profileData.personalProfile.name}\nTitle: ${profileData.personalProfile.title}\nSkills: ${profileData.learningProfile.expertiseAreas.join(', ')}\nExperience: ${profileData.workExperience.map(w => `${w.role} @ ${w.company}`).join(' | ')}\nProjects: ${profileData.projects.map(p => p.name).join(', ')}\n` : '';

      const prompt = `Prompt for tailor resume:\nYour objective is to generate a professional, 1-page, compelling resume tailored to the provided job description, maximizing interview chances by integrating best practices in content quality, keyword optimization, measurable achievements, and proper formatting.\n\nIf a tool, framework or skill doesn't match the ones mentioned in the Job description but a similar skill is mentioned, replace the tool/skill/framework with that keyword to match the JD. For example, if Tableau is mentioned but the requirement asks for PowerBI, replace it with PowerBI. Be ethical, don't replace if it is not logical.\n\nGuidelines to Follow:\n\nKeyword and Skill Optimization:\n- Analyze the job description and identify relevant keywords (hard and soft skills).\n- Match at least 80% of the job description’s keywords to align with applicant tracking systems (ATS).\n- Prioritize industry-relevant hard skills and soft skills in dedicated sections and throughout bullet points.\n\nIncorporate Measurable Metrics:\n- Quantify achievements using the XYZ formula: Accomplished X, measured by Y, by doing Z.\n- Include at least five measurable results that clearly demonstrate impact.\n- Avoid vague statements; use metrics to highlight value and effectiveness.\n\nResume Length and Structure:\n- Keep the resume between 400-500 words for optimal readability and engagement.\n- Maintain a clean, organized structure with clear headings and bullet points.\n- Exceptions for roles requiring longer resumes (e.g., academia, federal jobs, C-suite) should be appropriately handled.\n\nContent Quality and Language:\n- Eliminate buzzwords, clichés, and pronouns (e.g., “I,” “me,” “my”).\n- Use action-oriented, impactful language to emphasize accomplishments over duties.\n- Replace generic phrases with specific examples that showcase expertise and success.\n- Focus on selling professional experience, skills, and results, not merely summarizing past roles.\n\nAdditional Instructions:\n- Customize each section (Professional Summary, Experience, Skills, Education) to reflect relevance to the job.\n- Ensure consistent formatting, professional fonts, and appropriate use of whitespace.\n- Use concise bullet points, each starting with a strong action verb.\n\nGenerate the resume in markdown format to be further written to a PDF file. Return only the resume content and nothing else.\n\nJob Description:\n${jdText}\n\nReference Profile (optional):\n${profileContext}\n\nOptional current resume text:\n${resumeText || '(none provided)'}\n`;

      const resp = await fetch(`https://generativelanguage.googleapis.com/v1/models/gemini-1.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [ { role: "user", parts: [{ text: prompt }] } ],
            generationConfig: { temperature: 0.2, topP: 0.9, maxOutputTokens: 2048 },
          }),
        }
      );
      if (!resp.ok) {
        const txt = await resp.text();
        throw new Error(`AI request failed: ${resp.status} ${txt}`);
      }
      const gen = (await resp.json()) as GeminiResponse;
      let content: string = (gen?.candidates?.[0]?.content?.parts || [])
        .map((p: GeminiPart) => p?.text || "")
        .join("\n");
      // Strip code fences if present
      content = content.replace(/^```(?:markdown|md)?\n?/i, '').replace(/\n?```\s*$/i, '').trim();
      setMarkdownOutput(content);
      toast.success("Markdown resume generated");
    } catch (e) {
      console.error(e);
      const message = e instanceof Error ? e.message : String(e);
      toast.error(message || "Failed to generate markdown resume");
    } finally {
      setMdLoading(false);
    }
  }

  function downloadMarkdown() {
    if (!markdownOutput.trim()) {
      toast.info("No markdown to download.");
      return;
    }
    const blob = new Blob([markdownOutput], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'tailored-resume.md';
    a.click();
    URL.revokeObjectURL(url);
  }

  function copyMarkdown() {
    if (!markdownOutput.trim()) return;
    navigator.clipboard.writeText(markdownOutput).then(() => toast.success('Copied markdown to clipboard'));
  }

  return (
    <section className="w-full">
      {/* Hero */}
      <Hero />

      {/* Builder */}
      <div id="builder" className="mt-10">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="resume" className="flex items-center gap-2">
              <FileText className="w-4 h-4" />
              Resume Builder
            </TabsTrigger>
            <TabsTrigger value="settings" className="flex items-center gap-2">
              <Settings className="w-4 h-4" />
              Settings
            </TabsTrigger>
          </TabsList>

          
          <TabsContent value="resume" className="mt-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
              {/* Left: Inputs */}
              <div className="flex flex-col gap-6">
                <JDInput jdText={jdText} setJdText={setJdText} />
                <ResumeSourceInput resumeText={resumeText} setResumeText={setResumeText} />
                <TargetingInputs role={role} setRole={setRole} company={company} setCompany={setCompany} apiKey={apiKey} setApiKey={setApiKey} />
                <Card>
                  <CardContent className="md:col-span-2 mt-2 flex flex-wrap gap-3 pt-6">
                    <Button variant="hero" disabled={!canGenerate || loading} onClick={generate}>
                      {loading ? "Generating..." : "Generate Tailored Resume (JSON)"}
                    </Button>
                    <Button variant="outline" disabled={!data || Object.keys(data).length === 0} onClick={handlePrint}>
                      Download PDF
                    </Button>
                    <Button variant="default" disabled={mdLoading} onClick={generateMarkdown}>
                      {mdLoading ? "Generating..." : "Generate Markdown Resume"}
                    </Button>
                    <Button variant="outline" disabled={!markdownOutput} onClick={downloadMarkdown}>
                      Download .md
                    </Button>
                    <Button variant="outline" disabled={!markdownOutput} onClick={copyMarkdown}>
                      Copy Markdown
                    </Button>
                    <Button variant="hero" disabled={!markdownOutput} onClick={() => handleMdPrint && handleMdPrint()}>
                      Download Markdown PDF
                    </Button>
                  </CardContent>
                </Card>
                {markdownOutput && (
                  <Card>
                    <CardHeader>
                      <CardTitle>Markdown Output</CardTitle>
                      <CardDescription>Copy, download, or print to PDF</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <Textarea value={markdownOutput} readOnly className="min-h-[240px] font-mono text-sm" />
                    </CardContent>
                  </Card>
                )}

                {/* Hidden printable area for Markdown */}
                <div className="hidden">
                  <div ref={mdPrintRef}>
                    <style>
                      {`
                        @page { margin: 18mm; }
                        * { box-sizing: border-box; }
                        body { font-family: Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial; }
                        h1, h2, h3 { margin: 0 0 8px; }
                        h1 { font-size: 20px; }
                        h2 { font-size: 16px; border-bottom: 1px solid #ddd; padding-bottom: 4px; }
                        h3 { font-size: 14px; }
                        p { margin: 6px 0; line-height: 1.4; }
                        ul { margin: 6px 0 6px 20px; }
                        li { margin: 2px 0; }
                        code { background: #f4f4f4; padding: 0 4px; border-radius: 3px; }
                        pre { background: #f4f4f4; padding: 8px; border-radius: 4px; overflow: auto; }
                        a { color: #0366d6; text-decoration: none; }
                        a:hover { text-decoration: underline; }
                      `}
                    </style>
                    <div dangerouslySetInnerHTML={{ __html: markdownToHtml(markdownOutput) }} />
                  </div>
                </div>
        </div>

              {/* Right: Preview */}
              <div className="sticky top-6">
                <ResumePreview ref={printRef} data={data} />
              </div>
            </div>
          </TabsContent>
          
          <TabsContent value="settings" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Application Settings</CardTitle>
                <CardDescription>Configure your API keys and preferences</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="text-sm font-medium mb-2 block">Google Gemini API Key</label>
                  <Input
                    placeholder="Enter your Gemini API key"
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    type="password"
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Your API key is stored locally and never sent to our servers. 
                    <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:underline">
                      Get your free API key here
                    </a>
                  </p>
                </div>
                
                <div className="pt-4 border-t">
                  <h4 className="font-medium mb-2">Data Management</h4>
                  <div className="space-y-2">
                    <Button 
                      variant="outline" 
                      onClick={() => {
                        const data = localStorage.getItem("user_profile");
                        if (data) {
                          const blob = new Blob([data], { type: 'application/json' });
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement('a');
                          a.href = url;
                          a.download = 'profile-backup.json';
                          a.click();
                          URL.revokeObjectURL(url);
                          toast.success("Profile exported successfully!");
                        } else {
                          toast.error("No profile data to export");
                        }
                      }}
                      className="w-full"
                    >
                      Export Profile Data
                    </Button>
                    <Button 
                      variant="destructive" 
                      onClick={() => {
                        if (confirm("Are you sure you want to clear all profile and saved inputs? This cannot be undone.")) {
                          localStorage.removeItem("user_profile");
                          localStorage.removeItem("last_role");
                          localStorage.removeItem("last_company");
                          localStorage.removeItem("last_jd_text");
                          localStorage.removeItem("last_resume_text");
                          setProfileData(null);
                          toast.success("All saved data cleared");
                        }
                      }}
                      className="w-full"
                    >
                      Clear All Data
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </section>
  );
}
