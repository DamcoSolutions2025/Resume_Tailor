import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export type ResumeTemplate = 'professional' | 'modern' | 'classic';

interface TemplateSelectorProps {
  selectedTemplate: ResumeTemplate;
  onTemplateChange: (template: ResumeTemplate) => void;
}

export default function TemplateSelector({ selectedTemplate, onTemplateChange }: TemplateSelectorProps) {
  const templates = [
    {
      id: 'professional' as ResumeTemplate,
      name: 'Professional',
      description: 'Two-column layout with dark sidebar - perfect for tech roles',
      preview: (
        <div className="w-full h-24 bg-white border rounded flex">
          <div className="w-1/3 bg-slate-700"></div>
          <div className="flex-1 bg-white p-2">
            <div className="h-2 bg-gray-300 rounded mb-1"></div>
            <div className="h-1 bg-gray-200 rounded mb-1"></div>
            <div className="h-1 bg-gray-200 rounded w-3/4"></div>
          </div>
        </div>
      )
    },
    {
      id: 'modern' as ResumeTemplate,
      name: 'Modern',
      description: 'Clean single-column layout with accent colors',
      preview: (
        <div className="w-full h-24 bg-white border rounded p-2">
          <div className="h-3 bg-blue-500 rounded mb-2"></div>
          <div className="h-1 bg-gray-300 rounded mb-1"></div>
          <div className="h-1 bg-gray-200 rounded mb-1"></div>
          <div className="h-1 bg-gray-200 rounded w-2/3"></div>
        </div>
      )
    },
    {
      id: 'classic' as ResumeTemplate,
      name: 'Classic',
      description: 'Traditional single-column format - ATS friendly',
      preview: (
        <div className="w-full h-24 bg-white border rounded p-2">
          <div className="h-2 bg-gray-800 rounded mb-2"></div>
          <div className="h-1 bg-gray-300 rounded mb-1"></div>
          <div className="h-1 bg-gray-200 rounded mb-1"></div>
          <div className="h-1 bg-gray-200 rounded w-3/4"></div>
        </div>
      )
    }
  ];

  return (
    <Card>
      <CardContent className="pt-6">
        <h3 className="font-semibold mb-4">Choose Resume Template</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {templates.map((template) => (
            <div key={template.id} className="space-y-2">
              <div className="cursor-pointer" onClick={() => onTemplateChange(template.id)}>
                {template.preview}
              </div>
              <div className="text-center">
                <Button
                  variant={selectedTemplate === template.id ? "default" : "outline"}
                  size="sm"
                  onClick={() => onTemplateChange(template.id)}
                  className="w-full"
                >
                  {template.name}
                </Button>
                <p className="text-xs text-muted-foreground mt-1">
                  {template.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}