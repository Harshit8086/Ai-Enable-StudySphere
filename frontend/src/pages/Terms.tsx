import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

const Terms = () => {
  return (
    <div className="min-h-screen bg-background p-8">
      <div className="max-w-3xl mx-auto">
        <Link to="/" className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground mb-8">
          <ArrowLeft size={18} /> Back to Home
        </Link>
        <h1 className="text-4xl font-bold text-foreground mb-6">Terms of Service</h1>
        <div className="prose prose-invert max-w-none text-muted-foreground space-y-4">
          <p>Last updated: February 2026</p>
          <p>Welcome to StudySphere. By accessing and using our application, you agree to be bound by these Terms of Service.</p>
          <h2 className="text-xl font-semibold text-foreground mt-6">Acceptance of Terms</h2>
          <p>By using StudySphere, you agree to these terms. If you do not agree to these terms, please do not use our service.</p>
          <h2 className="text-xl font-semibold text-foreground mt-6">Use License</h2>
          <p>StudySphere grants you a personal, non-exclusive, non-transferable license to use our application for your personal, non-commercial educational purposes.</p>
          <h2 className="text-xl font-semibold text-foreground mt-6">User Accounts</h2>
          <p>You are responsible for maintaining the confidentiality of your account and password. You agree to accept responsibility for all activities that occur under your account.</p>
          <h2 className="text-xl font-semibold text-foreground mt-6">Prohibited Uses</h2>
          <p>You may not use our service for any unlawful purpose or to violate any applicable regulations. You may not attempt to gain unauthorized access to any part of our application.</p>
          <h2 className="text-xl font-semibold text-foreground mt-6">Limitation of Liability</h2>
          <p>StudySphere shall not be liable for any indirect, incidental, special, consequential, or punitive damages resulting from your use of or inability to use the service.</p>
          <h2 className="text-xl font-semibold text-foreground mt-6">Contact Information</h2>
          <p>For questions about these Terms of Service, please contact us through the app.</p>
        </div>
      </div>
    </div>
  );
};

export default Terms;
