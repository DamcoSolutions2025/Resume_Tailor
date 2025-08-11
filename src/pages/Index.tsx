import ResumeForm from "@/components/ResumeForm";
import { useAppContext } from "@/context/AppContext";

const Index = () => {
  // Ensure context is initialized
  useAppContext();
  return (
    <main className="min-h-screen container py-10 space-y-8">
      <ResumeForm />
    </main>
  );
};

export default Index;
