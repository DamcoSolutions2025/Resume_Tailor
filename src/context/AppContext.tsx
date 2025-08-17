import { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { ResumeData } from "@/components/ResumePreview";
import type { ProfileData } from "@/components/ProfileForm";

type AppContextState = {
  jdText: string;
  setJdText: (v: string) => void;
  resumeText: string;
  setResumeText: (v: string) => void;
  role: string;
  setRole: (v: string) => void;
  company: string;
  setCompany: (v: string) => void;
  apiKey: string;
  setApiKey: (v: string) => void;
  loading: boolean;
  setLoading: (v: boolean) => void;
  data: ResumeData;
  setData: (d: ResumeData) => void;
  profileData: ProfileData | null;
  setProfileData: (p: ProfileData | null) => void;
  canGenerate: boolean;
};

const AppContext = createContext<AppContextState | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [jdText, setJdText] = useState("");
  const [resumeText, setResumeText] = useState("");
  const [role, setRole] = useState("");
  const [company, setCompany] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<ResumeData>({});
  const [profileData, setProfileData] = useState<ProfileData | null>(null);

  // Load persisted
  useEffect(() => {
    const savedKey = localStorage.getItem("gemini_api_key");
    if (savedKey) setApiKey(savedKey);
    const savedProfile = localStorage.getItem("user_profile");
    if (savedProfile) {
      try { setProfileData(JSON.parse(savedProfile)); } catch {}
    }
    const savedRole = localStorage.getItem("last_role");
    const savedCompany = localStorage.getItem("last_company");
    const savedJd = localStorage.getItem("last_jd_text");
    const savedResume = localStorage.getItem("last_resume_text");
    if (savedRole) setRole(savedRole);
    if (savedCompany) setCompany(savedCompany);
    if (savedJd) setJdText(savedJd);
    if (savedResume) setResumeText(savedResume);
  }, []);

  // Persist
  useEffect(() => { if (apiKey) localStorage.setItem("gemini_api_key", apiKey); }, [apiKey]);
  useEffect(() => { localStorage.setItem("last_role", role); }, [role]);
  useEffect(() => { localStorage.setItem("last_company", company); }, [company]);
  useEffect(() => { localStorage.setItem("last_jd_text", jdText); }, [jdText]);
  useEffect(() => { localStorage.setItem("last_resume_text", resumeText); }, [resumeText]);

  // Allow generation if JD and API key present (profile/resume optional)
  const canGenerate = useMemo(() => {
    const hasJd = jdText.trim().length > 30;
    const hasKey = apiKey.trim().length > 10;
    return hasJd && hasKey;
  }, [jdText, apiKey]);

  const value: AppContextState = {
    jdText, setJdText,
    resumeText, setResumeText,
    role, setRole,
    company, setCompany,
    apiKey, setApiKey,
    loading, setLoading,
    data, setData,
    profileData, setProfileData,
    canGenerate,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useAppContext(): AppContextState {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useAppContext must be used within AppProvider");
  return ctx;
}


