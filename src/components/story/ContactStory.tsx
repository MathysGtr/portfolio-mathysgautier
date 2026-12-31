import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { ContactIntro, ContactTopics } from "@/components/ContactParts";
import { ProfileContactLink } from "@/components/HomeProfile";
import { SplitWords } from "@/components/story/SplitWords";
import { StoryScreen } from "@/components/story/StoryScreen";
import { SUBJECT_OPTIONS } from "@/lib/contact-validation";

/* Chapitre « contact » du récit : titre sous barres de caviardage, sujets en petites
   annonces, puis le lien existant « Prendre contact ». Aucun texte n'est écrit ici. */

const redactTitle = (children: ReactNode) => <SplitWords variant="redact">{children}</SplitWords>;

export function ContactStory() {
  return (
    <div className="mx-auto max-w-5xl px-6 py-16 sm:py-24">
      <StoryScreen className="story-contact-intro">
        <ContactIntro as="h2" wrap={redactTitle} />
      </StoryScreen>
      <StoryScreen className="story-ads mt-14 max-w-3xl text-sm leading-relaxed text-muted-foreground">
        <ContactTopics renderTopic={(children, index) => (
          <Link to="/contact" search={{ subject: SUBJECT_OPTIONS[index] }} className="story-topic-link no-link-underline">
            {children}
          </Link>
        )} />
      </StoryScreen>
      <StoryScreen className="story-rise mt-14 flex text-sm">
        <span className="story-run-border">
          <ProfileContactLink className="story-loop-link story-contact-cta no-link-underline">
            <ArrowUpRight className="story-cta-arrow ml-2 h-3.5 w-3.5" aria-hidden="true" />
          </ProfileContactLink>
        </span>
      </StoryScreen>
    </div>
  );
}
