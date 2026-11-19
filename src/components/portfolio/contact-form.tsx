"use client";

import {useState, type FormEvent} from "react";
import {CircleNotchIcon, PaperPlaneRightIcon} from "@phosphor-icons/react";
import {Input} from "@/components/ui/input";
import {Textarea} from "@/components/ui/textarea";
import {Button} from "@/components/ui/button";
import {Alert} from "@/components/ui/alert";
import {
    sanitizeContactPayload,
    validateContactPayload,
} from "@/lib/validation/contact";
import type {
    ContactFormPayload,
    ContactValidationErrors,
} from "@/types/portfolio";

type SubmissionStatus = "idle" | "submitting" | "success" | "error";

const INITIAL_VALUES: ContactFormPayload = {
    name: "",
    email: "",
    message: "",
};

interface ContactApiResponse {
    ok?: boolean;
    message?: string;
    errors?: ContactValidationErrors;
}

export function ContactForm() {
    const [values, setValues] = useState<ContactFormPayload>(INITIAL_VALUES);
    const [errors, setErrors] = useState<ContactValidationErrors>({});
    const [status, setStatus] = useState<SubmissionStatus>("idle");
    const [feedbackMessage, setFeedbackMessage] = useState<string>("");

    function handleFieldChange<K extends keyof ContactFormPayload>(
        field: K,
        value: ContactFormPayload[K],
    ) {
        setValues((prev) => ({...prev, [field]: value}));

        if (errors[field]) {
            setErrors((prev) => {
                const next = {...prev};
                delete next[field];
                return next;
            });
        }

        if (status === "error" || status === "success") {
            setStatus("idle");
            setFeedbackMessage("");
        }
    }

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (status === "submitting") return;

        const sanitized = sanitizeContactPayload(values);
        const validation = validateContactPayload(sanitized);

        if (!validation.valid) {
            setErrors(validation.errors);
            setStatus("idle");
            return;
        }

        setErrors({});
        setStatus("submitting");
        setFeedbackMessage("");

        try {
            const response = await fetch("/api/contact", {
                method: "POST",
                headers: {"Content-Type": "application/json"},
                body: JSON.stringify(sanitized),
            });

            const data: ContactApiResponse = await response
                .json()
                .catch(() => ({}));

            if (!response.ok) {
                if (data.errors) {
                    setErrors(data.errors);
                }
                setStatus("error");
                setFeedbackMessage(
                    data.message ||
                    "Unable to send your message right now. Please try again shortly.",
                );
                return;
            }

            setValues(INITIAL_VALUES);
            setStatus("success");
            setFeedbackMessage(
                data.message || "Thanks for reaching out! Your message has been sent.",
            );
        } catch {
            setStatus("error");
            setFeedbackMessage(
                "A network error occurred while sending your message. Please try again.",
            );
        }
    }

    const isSubmitting = status === "submitting";

    return (
        <form
            onSubmit={handleSubmit}
            noValidate
            className="space-y-4"
            aria-label="Contact form"
        >
            <Input
                name="name"
                label="Name"
                type="text"
                autoComplete="name"
                placeholder="Deepak Desai"
                required
                value={values.name}
                onChange={(event) => handleFieldChange("name", event.target.value)}
                error={errors.name}
                disabled={isSubmitting}
            />

            <Input
                name="email"
                label="Email"
                type="email"
                autoComplete="email"
                placeholder="deepakdesai@example.com"
                required
                value={values.email}
                onChange={(event) => handleFieldChange("email", event.target.value)}
                error={errors.email}
                disabled={isSubmitting}
            />

            <Textarea
                name="message"
                label="Message"
                placeholder="Enter your message..."
                rows={5}
                required
                value={values.message}
                onChange={(event) => handleFieldChange("message", event.target.value)}
                error={errors.message}
                disabled={isSubmitting}
            />

            {status === "success" && feedbackMessage && (
                <Alert variant="success" title="Message received">
                    {feedbackMessage}
                </Alert>
            )}

            {status === "error" && feedbackMessage && (
                <Alert variant="error" title="Could not send message">
                    {feedbackMessage}
                </Alert>
            )}

            <div className="flex justify-center pt-2 sm:justify-start">
                <Button
                    type="submit"
                    variant="primary"
                    size="md"
                    isLoading={isSubmitting}
                    className="rounded-[var(--radius-lg)] px-6"
                >
                    {isSubmitting ? (
                        <>
                            <CircleNotchIcon
                                size={16}
                                weight="bold"
                                aria-hidden="true"
                                className="animate-spin"
                            />
                            <span>Sending...</span>
                        </>
                    ) : (
                        <>
                            <span>Send message</span>
                            <PaperPlaneRightIcon
                                size={15}
                                weight="fill"
                                aria-hidden="true"
                            />
                        </>
                    )}
                </Button>
            </div>
        </form>
    );
}
