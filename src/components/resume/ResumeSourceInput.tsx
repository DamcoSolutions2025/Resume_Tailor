import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { extractTextFromPdf } from "@/lib/pdf";
import { toast } from "sonner";

type Props = {
  resumeText: string;
  setResumeText: (v: string) => void;
};

export default function ResumeSourceInput({ resumeText, setResumeText }: Props) {
  async function handleUpload(file: File) {
    try {
      const ext = file.name.toLowerCase();
      if (ext.endsWith(".pdf")) {
        setResumeText(await extractTextFromPdf(file));
      } else if (ext.endsWith(".txt") || ext.endsWith(".md")) {
        const reader = new FileReader();
        const text = await new Promise<string>((resolve, reject) => {
          reader.onerror = () => reject(new Error("Failed to read file"));
          reader.onload = () => resolve(String(reader.result || ""));
          reader.readAsText(file);
        });
        setResumeText(text);
      } else {
        toast.warning("Unsupported resume file. Please upload PDF or TXT.");
      }
    } catch (e) {
      console.error(e);
      toast.error("Couldn't read the resume file.");
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Your Current Resume (optional)</CardTitle>
        <CardDescription>Helps the AI preserve your experience while upgrading it</CardDescription>
      </CardHeader>
      <CardContent className="pt-2">
        <Tabs defaultValue="upload">
          <TabsList>
            <TabsTrigger value="upload">Upload</TabsTrigger>
            <TabsTrigger value="paste">Paste</TabsTrigger>
          </TabsList>
          <TabsContent value="upload">
            <Input
              type="file"
              accept=".pdf,.txt,.md"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handleUpload(f);
              }}
            />
          </TabsContent>
          <TabsContent value="paste">
            <Textarea
              value={resumeText}
              onChange={(e) => setResumeText(e.target.value)}
              placeholder="Paste your current resume here (optional)..."
              className="min-h-[10rem]"
            />
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}


