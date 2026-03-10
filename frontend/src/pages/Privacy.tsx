import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

const Privacy = () => {
  return (
    <div className="min-h-screen bg-background p-8">
      <div className="max-w-3xl mx-auto">
        <Link to="/" className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground mb-8">
          <ArrowLeft size={18} /> Back to Home
        </Link>
        <h1 className="text-4xl font-bold text-foreground mb-6">Privacy Policy</h1>
        <div className="prose prose-invert max-w-none text-muted-foreground space-y-4">
          <p>Last updated: February 2026</p>
          <p>At StudySphere, we take your privacy seriously. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our application.</p>
          <h2 className="text-xl font-semibold text-foreground mt-6">Information We Collect</h2>
          <p>We collect information that you provide directly to us, including your name, email address, and study preferences. We also collect data about your study habits, progress, and achievements to personalize your experience.</p>
          <h2 className="text-xl font-semibold text-foreground mt-6">How We Use Your Information</h2>
          <p>We use the information we collect to provide, maintain, and improve our services. This includes tracking your study progress, generating analytics, and providing AI-powered recommendations.</p>
          <h2 className="text-xl font-semibold text-foreground mt-6">Data Security</h2>
          <p>We implement appropriate technical and organizational measures to protect your personal information against unauthorized access, alteration, disclosure, or destruction.</p>
          <h2 className="text-xl font-semibold text-foreground mt-6">Contact Us</h2>
          <p>If you have any questions about this Privacy Policy, please contact us through our app or email support.</p>
        </div>
      </div>
    </div>
  );
};

export default Privacy;
