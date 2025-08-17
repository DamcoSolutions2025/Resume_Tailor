import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Plus, X, Save, Upload } from "lucide-react";
import { toast } from "sonner";

export interface WorkExperience {
  id: string;
  company: string;
  role: string;
  startDate: string;
  endDate: string;
  description: string;
  achievements: string[];
  clientInteractions: string;
  technologiesUsed: string[];
  projectsDelivered: string[];
}

export interface Project {
  id: string;
  name: string;
  description: string;
  role: string;
  duration: string;
  stakeholders: string;
  technologies: string[];
  outcomes: string[];
  clientFeedback: string;
}

export interface Certification {
  id: string;
  name: string;
  issuer: string;
  dateObtained: string;
  expiryDate: string;
  credentialId: string;
  verificationUrl: string;
}

export interface LearningProfile {
  currentlyLearning: string[];
  readyToLearn: string[];
  expertiseAreas: string[];
  learningGoals: string;
  preferredLearningMethods: string[];
}

export interface PersonalProfile {
  name: string;
  title: string;
  email: string;
  phone: string;
  location: string;
  linkedIn: string;
  portfolio: string;
  github: string;
  summary: string;
  careerObjectives: string;
  yearsOfExperience: number;
}

export interface ProfileData {
  personalProfile: PersonalProfile;
  workExperience: WorkExperience[];
  projects: Project[];
  certifications: Certification[];
  learningProfile: LearningProfile;
  lastUpdated: string;
}

const defaultPersonalProfile: PersonalProfile = {
  name: "",
  title: "",
  email: "",
  phone: "",
  location: "",
  linkedIn: "",
  portfolio: "",
  github: "",
  summary: "",
  careerObjectives: "",
  yearsOfExperience: 0,
};

const defaultLearningProfile: LearningProfile = {
  currentlyLearning: [],
  readyToLearn: [],
  expertiseAreas: [],
  learningGoals: "",
  preferredLearningMethods: [],
};

interface ProfileFormProps {
  onProfileUpdate: (profile: ProfileData) => void;
}

export default function ProfileForm({ onProfileUpdate }: ProfileFormProps) {
  const [personalProfile, setPersonalProfile] = useState<PersonalProfile>(defaultPersonalProfile);
  const [workExperience, setWorkExperience] = useState<WorkExperience[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [certifications, setCertifications] = useState<Certification[]>([]);
  const [learningProfile, setLearningProfile] = useState<LearningProfile>(defaultLearningProfile);

  // Load saved profile data
  useEffect(() => {
    const savedProfile = localStorage.getItem("user_profile");
    if (savedProfile) {
      try {
        const profile: ProfileData = JSON.parse(savedProfile);
        setPersonalProfile(profile.personalProfile || defaultPersonalProfile);
        setWorkExperience(profile.workExperience || []);
        setProjects(profile.projects || []);
        setCertifications(profile.certifications || []);
        setLearningProfile(profile.learningProfile || defaultLearningProfile);
      } catch (error) {
        console.error("Error loading profile:", error);
      }
    }
  }, []);

  const saveProfile = () => {
    const profileData: ProfileData = {
      personalProfile,
      workExperience,
      projects,
      certifications,
      learningProfile,
      lastUpdated: new Date().toISOString(),
    };

    localStorage.setItem("user_profile", JSON.stringify(profileData));
    onProfileUpdate(profileData);
    toast.success("Profile saved successfully!");
  };

  const addWorkExperience = () => {
    const newExperience: WorkExperience = {
      id: Date.now().toString(),
      company: "",
      role: "",
      startDate: "",
      endDate: "",
      description: "",
      achievements: [],
      clientInteractions: "",
      technologiesUsed: [],
      projectsDelivered: [],
    };
    setWorkExperience([...workExperience, newExperience]);
  };

  const updateWorkExperience = (id: string, field: keyof WorkExperience, value: any) => {
    setWorkExperience(workExperience.map(exp => 
      exp.id === id ? { ...exp, [field]: value } : exp
    ));
  };

  const removeWorkExperience = (id: string) => {
    setWorkExperience(workExperience.filter(exp => exp.id !== id));
  };

  const addProject = () => {
    const newProject: Project = {
      id: Date.now().toString(),
      name: "",
      description: "",
      role: "",
      duration: "",
      stakeholders: "",
      technologies: [],
      outcomes: [],
      clientFeedback: "",
    };
    setProjects([...projects, newProject]);
  };

  const updateProject = (id: string, field: keyof Project, value: any) => {
    setProjects(projects.map(project => 
      project.id === id ? { ...project, [field]: value } : project
    ));
  };

  const removeProject = (id: string) => {
    setProjects(projects.filter(project => project.id !== id));
  };

  const addCertification = () => {
    const newCertification: Certification = {
      id: Date.now().toString(),
      name: "",
      issuer: "",
      dateObtained: "",
      expiryDate: "",
      credentialId: "",
      verificationUrl: "",
    };
    setCertifications([...certifications, newCertification]);
  };

  const updateCertification = (id: string, field: keyof Certification, value: string) => {
    setCertifications(certifications.map(cert => 
      cert.id === id ? { ...cert, [field]: value } : cert
    ));
  };

  const removeCertification = (id: string) => {
    setCertifications(certifications.filter(cert => cert.id !== id));
  };

  const addSkillToLearning = (category: keyof LearningProfile, skill: string) => {
    if (skill.trim() && Array.isArray(learningProfile[category])) {
      setLearningProfile({
        ...learningProfile,
        [category]: [...(learningProfile[category] as string[]), skill.trim()]
      });
    }
  };

  const removeSkillFromLearning = (category: keyof LearningProfile, index: number) => {
    if (Array.isArray(learningProfile[category])) {
      const updated = [...(learningProfile[category] as string[])];
      updated.splice(index, 1);
      setLearningProfile({
        ...learningProfile,
        [category]: updated
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Personal Profile */}
      <Card>
        <CardHeader>
          <CardTitle>Personal Profile</CardTitle>
          <CardDescription>Your basic information and professional summary</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              placeholder="Full Name"
              value={personalProfile.name}
              onChange={(e) => setPersonalProfile({...personalProfile, name: e.target.value})}
            />
            <Input
              placeholder="Professional Title"
              value={personalProfile.title}
              onChange={(e) => setPersonalProfile({...personalProfile, title: e.target.value})}
            />
            <Input
              placeholder="Email"
              type="email"
              value={personalProfile.email}
              onChange={(e) => setPersonalProfile({...personalProfile, email: e.target.value})}
            />
            <Input
              placeholder="Phone"
              value={personalProfile.phone}
              onChange={(e) => setPersonalProfile({...personalProfile, phone: e.target.value})}
            />
            <Input
              placeholder="Location"
              value={personalProfile.location}
              onChange={(e) => setPersonalProfile({...personalProfile, location: e.target.value})}
            />
            <Input
              placeholder="Years of Experience"
              type="number"
              value={personalProfile.yearsOfExperience}
              onChange={(e) => setPersonalProfile({...personalProfile, yearsOfExperience: parseInt(e.target.value) || 0})}
            />
            <Input
              placeholder="LinkedIn URL"
              value={personalProfile.linkedIn}
              onChange={(e) => setPersonalProfile({...personalProfile, linkedIn: e.target.value})}
            />
            <Input
              placeholder="Portfolio URL"
              value={personalProfile.portfolio}
              onChange={(e) => setPersonalProfile({...personalProfile, portfolio: e.target.value})}
            />
            <Input
              placeholder="GitHub URL"
              value={personalProfile.github}
              onChange={(e) => setPersonalProfile({...personalProfile, github: e.target.value})}
            />
          </div>
          <Textarea
            placeholder="Professional Summary"
            value={personalProfile.summary}
            onChange={(e) => setPersonalProfile({...personalProfile, summary: e.target.value})}
            className="min-h-[100px]"
          />
          <Textarea
            placeholder="Career Objectives"
            value={personalProfile.careerObjectives}
            onChange={(e) => setPersonalProfile({...personalProfile, careerObjectives: e.target.value})}
            className="min-h-[80px]"
          />
        </CardContent>
      </Card>

      {/* Work Experience */}
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>Work Experience</CardTitle>
              <CardDescription>Your professional work history and achievements</CardDescription>
            </div>
            <Button onClick={addWorkExperience} size="sm">
              <Plus className="w-4 h-4 mr-2" />
              Add Experience
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {workExperience.map((exp) => (
            <div key={exp.id} className="border rounded-lg p-4 space-y-4">
              <div className="flex justify-between items-start">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 flex-1">
                  <Input
                    placeholder="Company"
                    value={exp.company}
                    onChange={(e) => updateWorkExperience(exp.id, "company", e.target.value)}
                  />
                  <Input
                    placeholder="Role"
                    value={exp.role}
                    onChange={(e) => updateWorkExperience(exp.id, "role", e.target.value)}
                  />
                  <Input
                    placeholder="Start Date"
                    value={exp.startDate}
                    onChange={(e) => updateWorkExperience(exp.id, "startDate", e.target.value)}
                  />
                  <Input
                    placeholder="End Date (or Present)"
                    value={exp.endDate}
                    onChange={(e) => updateWorkExperience(exp.id, "endDate", e.target.value)}
                  />
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => removeWorkExperience(exp.id)}
                  className="ml-2"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
              <Textarea
                placeholder="Job Description"
                value={exp.description}
                onChange={(e) => updateWorkExperience(exp.id, "description", e.target.value)}
                className="min-h-[80px]"
              />
              <Textarea
                placeholder="Client Interactions & Stakeholder Management"
                value={exp.clientInteractions}
                onChange={(e) => updateWorkExperience(exp.id, "clientInteractions", e.target.value)}
                className="min-h-[60px]"
              />
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Projects */}
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>Projects Delivered</CardTitle>
              <CardDescription>Applications and projects you've successfully delivered</CardDescription>
            </div>
            <Button onClick={addProject} size="sm">
              <Plus className="w-4 h-4 mr-2" />
              Add Project
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {projects.map((project) => (
            <div key={project.id} className="border rounded-lg p-4 space-y-4">
              <div className="flex justify-between items-start">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 flex-1">
                  <Input
                    placeholder="Project Name"
                    value={project.name}
                    onChange={(e) => updateProject(project.id, "name", e.target.value)}
                  />
                  <Input
                    placeholder="Your Role"
                    value={project.role}
                    onChange={(e) => updateProject(project.id, "role", e.target.value)}
                  />
                  <Input
                    placeholder="Duration"
                    value={project.duration}
                    onChange={(e) => updateProject(project.id, "duration", e.target.value)}
                  />
                  <Input
                    placeholder="Stakeholders/Clients"
                    value={project.stakeholders}
                    onChange={(e) => updateProject(project.id, "stakeholders", e.target.value)}
                  />
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => removeProject(project.id)}
                  className="ml-2"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
              <Textarea
                placeholder="Project Description"
                value={project.description}
                onChange={(e) => updateProject(project.id, "description", e.target.value)}
                className="min-h-[80px]"
              />
              <Textarea
                placeholder="Client Feedback & Outcomes"
                value={project.clientFeedback}
                onChange={(e) => updateProject(project.id, "clientFeedback", e.target.value)}
                className="min-h-[60px]"
              />
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Certifications */}
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>Certifications</CardTitle>
              <CardDescription>Your professional certifications and credentials</CardDescription>
            </div>
            <Button onClick={addCertification} size="sm">
              <Plus className="w-4 h-4 mr-2" />
              Add Certification
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {certifications.map((cert) => (
            <div key={cert.id} className="border rounded-lg p-4 space-y-4">
              <div className="flex justify-between items-start">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 flex-1">
                  <Input
                    placeholder="Certification Name"
                    value={cert.name}
                    onChange={(e) => updateCertification(cert.id, "name", e.target.value)}
                  />
                  <Input
                    placeholder="Issuing Organization"
                    value={cert.issuer}
                    onChange={(e) => updateCertification(cert.id, "issuer", e.target.value)}
                  />
                  <Input
                    placeholder="Date Obtained"
                    value={cert.dateObtained}
                    onChange={(e) => updateCertification(cert.id, "dateObtained", e.target.value)}
                  />
                  <Input
                    placeholder="Expiry Date (if applicable)"
                    value={cert.expiryDate}
                    onChange={(e) => updateCertification(cert.id, "expiryDate", e.target.value)}
                  />
                  <Input
                    placeholder="Credential ID"
                    value={cert.credentialId}
                    onChange={(e) => updateCertification(cert.id, "credentialId", e.target.value)}
                  />
                  <Input
                    placeholder="Verification URL"
                    value={cert.verificationUrl}
                    onChange={(e) => updateCertification(cert.id, "verificationUrl", e.target.value)}
                  />
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => removeCertification(cert.id)}
                  className="ml-2"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Learning Profile */}
      <Card>
        <CardHeader>
          <CardTitle>Learning Profile</CardTitle>
          <CardDescription>Your skills, learning journey, and growth areas</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Areas of Expertise</label>
              <div className="flex flex-wrap gap-2 mb-2">
                {learningProfile.expertiseAreas.map((skill, index) => (
                  <Badge key={index} variant="default" className="flex items-center gap-1">
                    {skill}
                    <X 
                      className="w-3 h-3 cursor-pointer" 
                      onClick={() => removeSkillFromLearning("expertiseAreas", index)}
                    />
                  </Badge>
                ))}
              </div>
              <Input
                placeholder="Add expertise area (press Enter)"
                onKeyPress={(e) => {
                  if (e.key === 'Enter') {
                    addSkillToLearning("expertiseAreas", e.currentTarget.value);
                    e.currentTarget.value = '';
                  }
                }}
              />
            </div>

            <div>
              <label className="text-sm font-medium mb-2 block">Currently Learning</label>
              <div className="flex flex-wrap gap-2 mb-2">
                {learningProfile.currentlyLearning.map((skill, index) => (
                  <Badge key={index} variant="secondary" className="flex items-center gap-1">
                    {skill}
                    <X 
                      className="w-3 h-3 cursor-pointer" 
                      onClick={() => removeSkillFromLearning("currentlyLearning", index)}
                    />
                  </Badge>
                ))}
              </div>
              <Input
                placeholder="Add what you're currently learning (press Enter)"
                onKeyPress={(e) => {
                  if (e.key === 'Enter') {
                    addSkillToLearning("currentlyLearning", e.currentTarget.value);
                    e.currentTarget.value = '';
                  }
                }}
              />
            </div>

            <div>
              <label className="text-sm font-medium mb-2 block">Ready to Learn</label>
              <div className="flex flex-wrap gap-2 mb-2">
                {learningProfile.readyToLearn.map((skill, index) => (
                  <Badge key={index} variant="outline" className="flex items-center gap-1">
                    {skill}
                    <X 
                      className="w-3 h-3 cursor-pointer" 
                      onClick={() => removeSkillFromLearning("readyToLearn", index)}
                    />
                  </Badge>
                ))}
              </div>
              <Input
                placeholder="Add what you're ready to learn (press Enter)"
                onKeyPress={(e) => {
                  if (e.key === 'Enter') {
                    addSkillToLearning("readyToLearn", e.currentTarget.value);
                    e.currentTarget.value = '';
                  }
                }}
              />
            </div>

            <Textarea
              placeholder="Learning Goals & Career Development Plans"
              value={learningProfile.learningGoals}
              onChange={(e) => setLearningProfile({...learningProfile, learningGoals: e.target.value})}
              className="min-h-[100px]"
            />
          </div>
        </CardContent>
      </Card>

      {/* Save Button */}
      <div className="flex justify-end">
        <Button onClick={saveProfile} size="lg" className="flex items-center gap-2">
          <Save className="w-4 h-4" />
          Save Profile
        </Button>
      </div>
    </div>
  );
}
