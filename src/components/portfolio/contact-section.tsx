import {Container} from "@/components/ui/container";
import {SectionHeading} from "@/components/ui/section-heading";
import {ContactForm} from "@/components/portfolio/contact-form";
import type {ContactSectionContent} from "@/types/portfolio";

interface ContactSectionProps {
    title: string;
    contact: ContactSectionContent;
}

export function ContactSection({title, contact}: ContactSectionProps) {
    return (
        <section
            id="contact"
            aria-labelledby="contact-heading"
            className="pt-12 pb-16 sm:pt-16 sm:pb-24"
        >
            <Container>
                <SectionHeading id="contact-heading" title={title}/>

                <div className="grid grid-cols-1 gap-10 md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] md:gap-14">
                    <div className="space-y-3">
                        <h3 className="text-base font-bold text-ink-primary sm:text-lg">
                            {contact.heading}
                        </h3>
                        <p className="max-w-xs text-xs leading-relaxed text-ink-secondary sm:text-sm">
                            {contact.description}
                        </p>
                    </div>

                    <div>
                        <h3 className="mb-5 text-base font-bold text-ink-primary sm:text-lg">
                            {contact.formHeading}
                        </h3>
                        <ContactForm/>
                    </div>
                </div>
            </Container>
        </section>
    );
}
