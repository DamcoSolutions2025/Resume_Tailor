import { useRef, useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import ResumePreview, { type ResumeData } from "./ResumePreview";
import { useReactToPrint } from "react-to-print";
import { FileText, Settings, Download } from "lucide-react";
import Hero from "@/components/resume/Hero";
import JDInput from "@/components/resume/JDInput";
import ResumeSourceInput from "@/components/resume/ResumeSourceInput";
import TargetingInputs from "@/components/resume/TargetingInputs";
import { useAppContext } from "@/context/AppContext";
import { Textarea } from "@/components/ui/textarea";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";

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
  const handlePrint = useReactToPrint({ content: () => printRef.current, documentTitle: ' ' });

  // Markdown print support
  const mdPrintRef = useRef<HTMLDivElement>(null);
  const handleMdPrint = useReactToPrint({ content: () => mdPrintRef.current, documentTitle: ' ' });

  // PDF download with jsPDF
  const [pdfLoading, setPdfLoading] = useState(false);
  
  const downloadPDF = async () => {
    if (!printRef.current || !data || Object.keys(data).length === 0) {
      toast.error("No resume data to download");
      return;
    }

    setPdfLoading(true);
    try {
      const element = printRef.current;
      
      // Get the full scroll height to capture entire content
      const originalHeight = element.style.height;
      const originalMaxHeight = element.style.maxHeight;
      const originalOverflow = element.style.overflow;
      
      // Temporarily adjust styles to capture full content
      element.style.height = 'auto';
      element.style.maxHeight = 'none';
      element.style.overflow = 'visible';
      
      // Wait for layout to settle
      await new Promise(resolve => setTimeout(resolve, 100));
      
      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        backgroundColor: '#ffffff',
        height: element.scrollHeight,
        windowHeight: element.scrollHeight,
        scrollX: 0,
        scrollY: 0,
      });

      // Restore original styles
      element.style.height = originalHeight;
      element.style.maxHeight = originalMaxHeight;
      element.style.overflow = originalOverflow;

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      });

      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      const imgWidth = canvas.width;
      const imgHeight = canvas.height;
      
      // Calculate how many pages we need
      const ratio = pdfWidth / imgWidth;
      const scaledHeight = imgHeight * ratio;
      const pageHeight = pdfHeight;
      const totalPages = Math.ceil(scaledHeight / pageHeight);
      
      for (let i = 0; i < totalPages; i++) {
        if (i > 0) {
          pdf.addPage();
        }
        
        const yOffset = -(i * pageHeight / ratio);
        pdf.addImage(
          imgData, 
          'PNG', 
          0, 
          yOffset * ratio, 
          pdfWidth, 
          scaledHeight
        );
      }
      
      const fileName = `${data.name?.replace(/\s+/g, '_') || 'resume'}_${company || role || 'tailored'}.pdf`;
      pdf.save(fileName);
      
      toast.success("PDF downloaded successfully!");
    } catch (error) {
      console.error('PDF generation error:', error);
      toast.error("Failed to generate PDF. Please try again.");
    } finally {
      setPdfLoading(false);
    }
  };
  // Bulk import functionality moved out of ResumeForm

  // Upload handlers are moved into subcomponents JDInput and ResumeSourceInput

  // Lightweight markdown → HTML (headings, bold/italic, lists, inline code, links)
  function markdownToHtml(md: string): string {
    let html = md;
    html = html.replace(/\r\n/g, "\n");
    // Escape HTML
    html = html.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    // Code blocks (```)
    html = html.replace(/```([\s\S]*?)```/g, (_, p1) => `<pre><code>${p1}</code></pre>`);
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

// Enhanced JD analysis for better tailoring
const analyzeJD = (jd: string) => {
  const keywords = [];
  const techStack = [];
  const requirements = [];
  const responsibilities = [];
  
  // Extract technical keywords
  const techPatterns = [
    /\b(React|Angular|Vue|JavaScript|TypeScript|Node\.js|Python|Java|C\+\+|C#|Go|Rust|PHP|Ruby)\b/gi,
    /\b(AWS|Azure|GCP|Docker|Kubernetes|Jenkins|CI\/CD|DevOps|Terraform|Ansible)\b/gi,
    /\b(MongoDB|PostgreSQL|MySQL|Redis|Elasticsearch|GraphQL|REST|API|Microservices)\b/gi,
    /\b(Git|GitHub|GitLab|Jira|Agile|Scrum|Kanban|TDD|BDD|Unit Testing)\b/gi,
    /\b(HTML|CSS|SASS|SCSS|Tailwind|Bootstrap|Material-UI|Figma|Adobe)\b/gi
  ];
  
  techPatterns.forEach(pattern => {
    const matches = jd.match(pattern) || [];
    techStack.push(...matches.map((m: string) => m.trim()));
  });
  
  // Extract requirements (must have, required, etc.)
  const reqSections = jd.match(/(?:requirements?|qualifications?|must have|required|essential)[:\s]*(.*?)(?=\n\n|\n[A-Z]|$)/gis) || [];
  reqSections.forEach(section => {
    const items = section.split(/[•\-\*\n]/).filter(item => item.trim().length > 10);
    requirements.push(...items.map(item => item.trim()));
  });
  
  // Extract responsibilities
  const respSections = jd.match(/(?:responsibilities?|duties|you will|role)[:\s]*(.*?)(?=\n\n|\n[A-Z]|$)/gis) || [];
  respSections.forEach(section => {
    const items = section.split(/[•\-\*\n]/).filter(item => item.trim().length > 10);
    responsibilities.push(...items.map(item => item.trim()));
  });
  
  return {
    techStack: [...new Set(techStack)],
    requirements: requirements.slice(0, 10),
    responsibilities: responsibilities.slice(0, 8),
    keywords: [...new Set([...techStack, ...keywords])]
  };
};

const jdAnalysis = analyzeJD(jdText);

const prompt = `You are an elite ATS-optimized resume strategist. Analyze the job description deeply and create a laser-focused resume that maximizes keyword matching while maintaining authenticity. This resume must be SPECIFICALLY tailored to THIS job, not generic.

🎯 JOB ANALYSIS RESULTS:
- Key Technologies: ${jdAnalysis.techStack.join(', ')}
- Core Requirements: ${jdAnalysis.requirements.slice(0, 3).join(' | ')}
- Main Responsibilities: ${jdAnalysis.responsibilities.slice(0, 3).join(' | ')}

🔥 CRITICAL TAILORING RULES:
1. KEYWORD DENSITY: Use JD keywords naturally throughout (aim for 70%+ match)
2. ROLE ALIGNMENT: Mirror the exact job title and responsibilities in experience bullets
3. TECH STACK PRIORITY: Prioritize JD technologies in skills section (exact matches first)
4. IMPACT METRICS: Quantify achievements that relate to JD success metrics
5. COMPANY RESEARCH: If target company provided, reflect their values/culture

📊 ENHANCED CONTENT STRATEGY:

TITLE OPTIMIZATION:
- Use exact JD title or closest match from profile
- Include 1-2 key technologies from JD

SUMMARY FORMULA (40-60 words):
- Line 1: Years of experience + JD's top 2 technologies
- Line 2: Specific achievement matching JD requirements  
- Line 3: 2-3 JD keywords naturally integrated
- Line 4: Value proposition aligned with company needs

SKILLS SECTION (12-15 items):
- First 8: Exact JD technology matches
- Next 4-7: Related/transferable skills from profile
- Group by: Programming Languages | Frameworks | Tools | Cloud/DevOps

EXPERIENCE BULLETS (4-6 per role):
- Bullet 1: Direct JD responsibility match with metrics
- Bullet 2: Technology implementation (JD tech stack)
- Bullet 3: Problem-solving/optimization (quantified impact)
- Bullet 4: Collaboration/leadership (if JD mentions teamwork)
- Bullet 5-6: Additional relevant achievements

PROJECTS SELECTION:
- Choose 1-2 projects that best demonstrate JD requirements
- Reframe project descriptions using JD terminology
- Highlight technologies that match JD stack exactly

ACHIEVEMENTS SECTION (3-5 JD-ALIGNED ACCOMPLISHMENTS):
- Focus on achievements that directly relate to JD requirements
- Use metrics that matter for the target role (performance, efficiency, user impact)
- Include technology-specific accomplishments (e.g., "Reduced React app load time by 40%")
- Highlight leadership/collaboration achievements if JD emphasizes teamwork
- Showcase problem-solving wins relevant to the role's challenges
- Examples:
  * "Improved application performance by 50% using ${jdAnalysis.techStack.slice(0,2).join(' and ')}"
  * "Led cross-functional team of 5 developers in ${jdAnalysis.responsibilities[0]?.toLowerCase() || 'agile development'}"
  * "Reduced deployment time by 60% implementing CI/CD pipeline"
  * "Mentored 3 junior developers in ${jdAnalysis.techStack[0] || 'modern web technologies'}"

🎨 WRITING ENHANCEMENT:
- Replace generic terms with JD-specific language
- Use JD's preferred terminology (e.g., "full-stack" vs "full stack")
- Mirror JD's tone (startup casual vs enterprise formal)
- Include industry-specific metrics and KPIs

⚡ ATS OPTIMIZATION:
- Use standard section headers
- Include both acronyms and full forms (e.g., "CI/CD (Continuous Integration)")
- Avoid graphics, tables, or complex formatting
- Ensure 11+ font size equivalent spacing

🚫 AUTHENTICITY GUARDRAILS:
- Never fabricate companies, dates, or degrees
- Don't claim experience with technologies not in profile
- Adjust existing experience descriptions, don't invent new roles
- Keep all dates and employment history factually consistent

OUTPUT FORMAT: Valid JSON only, no markdown, no explanations.

SCHEMA:
{
  "name": "",
  "title": "",
  "contact": { "email": "", "phone": "", "location": "", "links": [""] },
  "summary": "",
  "skills": [""],
  "experience": [ { "company": "", "role": "", "start": "", "end": "", "bullets": [""] } ],
  "education": [ { "institution": "", "degree": "", "year": "", "details": "" } ],
  "projects": [ { "name": "", "link": "", "description": "", "bullets": [""] } ],
  "certifications": [ { "name": "", "issuer": "", "date": "", "credentialId": "", "verificationUrl": "" } ],
  "achievements": [""]
}

📋 SOURCE DATA:
JOB DESCRIPTION: ${jdText}

PROFILE DATA: ${profileContext}

CURRENT RESUME: ${resumeText || "(none provided)"}

TARGET ROLE: ${role || "(extract from JD)"}
TARGET COMPANY: ${company || "(extract from JD)"}

Generate a resume that would score 90%+ ATS match for this specific job.`;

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
      // Build comprehensive profile context including uploaded resume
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
      
      **Work Experience:**
      ${profileData.workExperience.map(exp => `
      - ${exp.role} at ${exp.company} (${exp.startDate} - ${exp.endDate})
        Description: ${exp.description}
        Technologies: ${exp.technologiesUsed.join(', ')}
        Achievements: ${exp.achievements.join(', ')}`).join('')}
      
      **Projects:**
      ${profileData.projects.map(project => `
      - ${project.name}: ${project.description}
        Technologies: ${project.technologies.join(', ')}
        Outcomes: ${project.outcomes.join(', ')}`).join('')}
      
      **Certifications:**
      ${profileData.certifications.map(cert => `
      - ${cert.name} by ${cert.issuer} (${cert.dateObtained})`).join('')}
      
      **Skills:**
      ${profileData.learningProfile.expertiseAreas.join(', ')}
      ` : '';

      const prompt = `You are an elite resume writer. Generate a professional resume in pure Markdown using the provided profile data and uploaded resume content. Tailor to the Job Description (JD) with keyword optimization and measurable outcomes. Use ONLY factual information from the provided data - DO NOT create dummy content.

CRITICAL RULES:
- Use ONLY the actual experience, companies, and details from the provided profile/resume data
- DO NOT create fictional companies, roles, or achievements
- If no profile data is provided, create a template with placeholder text
- Reverse-chronological order for Work Experience (most recent first)
- Plain Markdown only: headings and bullet lists; NO tables, images, columns, or HTML
- Match JD keywords naturally where they align with actual experience

Section Structure:

# [Actual Name from Profile] | [Actual Title]

- [Actual Email] | [Actual Phone] | [Actual Location] | [Actual LinkedIn] | [Actual Portfolio/GitHub]

## Professional Summary
- 2–4 sentences using actual experience and skills, tailored to JD requirements

## Work Experience
[Use ONLY actual work experience from profile data - DO NOT create dummy entries]
- [Actual Job Title] | [Actual Company] | [Actual Location] | [Actual Start Date] – [Actual End Date]
  - [Actual achievements and responsibilities from profile]
  - [Technologies actually used, matching JD where applicable]

## Education
[Use actual education from profile]
- [Actual Degree], [Actual Institution] | [Actual Year]

## Skills
- [Actual skills from profile, prioritizing JD matches]

## Certifications
[Use actual certifications from profile]
- [Actual Certification] — [Actual Issuer] | [Actual Date]

## Projects
[Use actual projects from profile]
- [Actual Project Name]: [Actual Description]
  - [Actual technologies and outcomes]

AUTHENTICITY REQUIREMENTS:
- Never fabricate companies, dates, or achievements
- Use exact company names, job titles, and dates from profile
- If insufficient data, use "[To be filled]" placeholders
- Reframe existing experience using JD terminology where truthful

Job Description:
${jdText}

ACTUAL PROFILE DATA:
${profileContext}

UPLOADED RESUME CONTENT:
${resumeText || '(No resume uploaded - use profile data only)'}

Generate authentic resume using ONLY the provided factual information.`;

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
                      {loading ? "Generating..." : "🎯 Generate Tailored Resume"}
                    </Button>
                    <Button 
                      variant="outline" 
                      disabled={!data || Object.keys(data).length === 0 || pdfLoading} 
                      onClick={downloadPDF}
                      className="flex items-center gap-2"
                    >
                      <Download className="w-4 h-4" />
                      {pdfLoading ? "Generating PDF..." : "Download PDF"}
                    </Button>
                    <Button variant="outline" disabled={!data || Object.keys(data).length === 0} onClick={handlePrint}>
                      Print Resume
                    </Button>
                    <Button variant="default" disabled={mdLoading} onClick={generateMarkdown}>
                      {mdLoading ? "Generating..." : "Generate Markdown"}
                    </Button>
                    <Button variant="outline" disabled={!markdownOutput} onClick={downloadMarkdown}>
                      Download .md
                    </Button>
                    <Button variant="outline" disabled={!markdownOutput} onClick={copyMarkdown}>
                      Copy Markdown
                    </Button>
                    <Button variant="outline" disabled={!markdownOutput} onClick={() => handleMdPrint && handleMdPrint()}>
                      Print Markdown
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
