import { Link } from "react-router-dom";
import { ArrowLeft, Mail, Github, Linkedin } from "lucide-react";

const Contact = () => {
  return (
    <div className="min-h-screen bg-background p-8">
      <div className="max-w-3xl mx-auto">
        <Link to="/" className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground mb-8">
          <ArrowLeft size={18} /> Back to Home
        </Link>
        <h1 className="text-4xl font-bold text-foreground mb-6">Contact Us</h1>
        <div className="prose prose-invert max-w-none text-muted-foreground space-y-4">
          <p>We'd love to hear from you! Get in touch with our team.</p>
          
          <h2 className="text-xl font-semibold text-foreground mt-6">General Inquiries</h2>
          <p>For general questions or support, please reach out to us through the StudySphere app.</p>
          
          <h2 className="text-xl font-semibold text-foreground mt-6">Developer</h2>
          <div className="flex flex-col gap-4 mt-4">
            <a 
              href="https://github.com/Harshit8086" 
              target="_blank" 
              rel="noopener noreferrer"
              className="flex items-center gap-3 p-4 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors text-foreground"
            >
              <Github size={24} />
              <span>GitHub</span>
            </a>
            <a 
              href="https://www.linkedin.com/in/harshit-kumar-b16a57282/" 
              target="_blank" 
              rel="noopener noreferrer"
              className="flex items-center gap-3 p-4 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors text-foreground"
            >
              <Linkedin size={24} />
              <span>LinkedIn</span>
            </a>
            <a 
              href="mailto:harshitsaha05@gmail.com"
              className="flex items-center gap-3 p-4 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors text-foreground"
            >
              <Mail size={24} />
              <span>harshitsaha05@gmail.com</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Contact;
