import heroImage from "@/assets/hero-gradient.jpg";
import { Button } from "@/components/ui/button";

export default function Hero() {
  return (
    <div className="relative overflow-hidden rounded-2xl border bg-card">
      <img
        src={heroImage}
        alt="abstract gradient background for AI resume builder"
        loading="lazy"
        className="absolute inset-0 h-full w-full object-cover opacity-70"
      />
      <div className="relative p-8 md:p-12 lg:p-16">
        <div className="max-w-3xl">
          <h1 className="text-4xl md:text-5xl font-bold leading-tight">
            <span className="bg-gradient-primary bg-clip-text text-transparent">AI Resume Tailor</span>
          </h1>
          <p className="mt-3 text-lg text-muted-foreground">
            Upload a job description and your current resume — get a 100x better, ATS-friendly resume tailored to that role and company.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button variant="hero" size="lg" onClick={() => {
              const el = document.getElementById("builder");
              el?.scrollIntoView({ behavior: "smooth" });
            }}>Start Building</Button>
            <Button variant="outline" size="lg" onClick={() => window.open("https://docs.lovable.dev/", "_blank")}>Learn More</Button>
          </div>
        </div>
      </div>
    </div>
  );
}


