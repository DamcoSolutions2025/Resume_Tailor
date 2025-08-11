import ProfileForm from "@/components/ProfileForm";
import { useAppContext } from "@/context/AppContext";
import ResumeForm from '../components/ResumeForm';
import ResumeSummary from '../components/ResumeSummary';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { DollarSign } from "lucide-react";

export default function ProfilePage() {
  const { setProfileData } = useAppContext();
  return (
    <main className="min-h-screen container py-10 space-y-8">
      <div className="flex-1 space-y-4 p-8 pt-6">
        <div className="flex items-center justify-between space-y-2">
          <h2 className="text-3xl font-bold tracking-tight">Profile</h2>
        </div>
        <Tabs defaultValue="overview" className="space-y-4">
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="profile">Profile</TabsTrigger>
            <TabsTrigger value="resume">Resume</TabsTrigger>
            <TabsTrigger value="summary">Resume Summary</TabsTrigger>
          </TabsList>
          <TabsContent value="overview" className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">
                    Total Revenue
                  </CardTitle>
                  <DollarSign className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
              </Card>
            </div>
          </TabsContent>
          <TabsContent value="profile" className="space-y-4">
            <ProfileForm onProfileUpdate={(p) => {
              localStorage.setItem("user_profile", JSON.stringify(p));
              setProfileData(p);
            }} />
          </TabsContent>
          <TabsContent value="resume" className="space-y-4">
            <ResumeForm />
          </TabsContent>
          <TabsContent value="summary" className="space-y-4">
            <ResumeSummary />
          </TabsContent>
        </Tabs>
      </div>
    </main>
  );
}


