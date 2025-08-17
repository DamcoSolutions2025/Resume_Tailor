import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

type Props = {
  role: string;
  setRole: (v: string) => void;
  company: string;
  setCompany: (v: string) => void;
  apiKey: string;
  setApiKey: (v: string) => void;
};

export default function TargetingInputs({ role, setRole, company, setCompany, apiKey, setApiKey }: Props) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Targeting</CardTitle>
        <CardDescription>Optional hints to get even better tailoring</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-3 md:grid-cols-2">
        <Input placeholder="Target role (optional)" value={role} onChange={(e) => setRole(e.target.value)} />
        <Input placeholder="Target company (optional)" value={company} onChange={(e) => setCompany(e.target.value)} />
        <div className="md:col-span-2">
          <Input
            placeholder="Google Gemini API key (required to generate)"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
          />
          <p className="text-xs text-muted-foreground mt-1">Your API key is used only in your browser and never stored.</p>
        </div>
      </CardContent>
    </Card>
  );
}


