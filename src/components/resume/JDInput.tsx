import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { extractTextFromPdf } from "@/lib/pdf";
import { toast } from "sonner";

type Props = {
  jdText: string;
  setJdText: (v: string) => void;
};

export default function JDInput({ jdText, setJdText }: Props) {
  async function handleUploadJD(file: File) {
    try {
      const ext = file.name.toLowerCase();
      if (ext.endsWith(".pdf")) {
        setJdText(await extractTextFromPdf(file));
      } else if (ext.endsWith(".txt") || ext.endsWith(".md")) {
        const reader = new FileReader();
        const text = await new Promise<string>((resolve, reject) => {
          reader.onerror = () => reject(new Error("Failed to read file"));
          reader.onload = () => resolve(String(reader.result || ""));
          reader.readAsText(file);
        });
        setJdText(text);
      } else {
        toast.warning("Unsupported JD file. Please upload PDF or TXT.");
      }
    } catch (e) {
      console.error(e);
      toast.error("Couldn't read the job description file.");
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Job Description</CardTitle>
        <CardDescription>Paste or upload the JD for the role you want</CardDescription>
      </CardHeader>
      <CardContent className="pt-2">
        <Tabs defaultValue="paste">
          <TabsList>
            <TabsTrigger value="paste">Paste</TabsTrigger>
            <TabsTrigger value="upload">Upload</TabsTrigger>
          </TabsList>
          <TabsContent value="paste">
            <Textarea
              value={jdText}
              onChange={(e) => setJdText(e.target.value)}
              placeholder="Paste the full job description here..."
              className="min-h-[12rem]"
            />
          </TabsContent>
          <TabsContent value="upload">
            <Input
              type="file"
              accept=".pdf,.txt,.md"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handleUploadJD(f);
              }}
            />
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}


