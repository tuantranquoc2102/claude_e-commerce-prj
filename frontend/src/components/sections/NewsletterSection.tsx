import { useState } from "react";
import { Mail, Send } from "lucide-react";
import toast from "react-hot-toast";

export interface NewsletterConfig {
  title?: string;
  subtitle?: string;
  placeholder?: string;
  button_label?: string;
}

export default function NewsletterSection({
  config,
}: {
  config: NewsletterConfig;
}) {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.includes("@")) {
      toast.error("Please enter a valid email");
      return;
    }
    setSubmitted(true);
    toast.success("Thanks! We'll keep you in the loop.");
    setEmail("");
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="bg-silver-shine bg-gradient-to-br from-silver-100 via-white to-cyan-accent/10 rounded-2xl p-8 sm:p-12 text-center border border-silver-200">
        <div className="inline-flex w-12 h-12 rounded-full bg-navy-900 text-white items-center justify-center mb-4">
          <Mail className="w-5 h-5" />
        </div>
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-navy-900">
          {config.title || "Catch the next wave"}
        </h2>
        {config.subtitle && (
          <p className="text-navy-500 mt-2 max-w-xl mx-auto">
            {config.subtitle}
          </p>
        )}
        <form
          onSubmit={onSubmit}
          className="mt-6 max-w-md mx-auto flex flex-col sm:flex-row gap-2"
        >
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={config.placeholder || "you@example.com"}
            className="input flex-1"
          />
          <button
            type="submit"
            disabled={submitted}
            className="btn-primary whitespace-nowrap disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
            {config.button_label || "Subscribe"}
          </button>
        </form>
        {submitted && (
          <p className="text-xs text-cyan-accent mt-3">
            ✓ Thanks for subscribing!
          </p>
        )}
      </div>
    </section>
  );
}
