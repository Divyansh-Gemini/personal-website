import type {
    ContactFormPayload,
    ContactValidationErrors,
} from "@/types/portfolio";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const CONTACT_LIMITS = {
    nameMin: 2,
    nameMax: 100,
    emailMax: 254,
    messageMin: 10,
    messageMax: 2000,
} as const;

export function sanitizeContactPayload(
    input: Partial<ContactFormPayload>,
): ContactFormPayload {
    return {
        name: typeof input.name === "string" ? input.name.trim() : "",
        email: typeof input.email === "string" ? input.email.trim() : "",
        message: typeof input.message === "string" ? input.message.trim() : "",
    };
}

export function validateContactPayload(
    payload: ContactFormPayload,
): { valid: boolean; errors: ContactValidationErrors } {
    const errors: ContactValidationErrors = {};

    if (!payload.name) {
        errors.name = "Please enter your name.";
    } else if (payload.name.length < CONTACT_LIMITS.nameMin) {
        errors.name = `Name must be at least ${CONTACT_LIMITS.nameMin} characters.`;
    } else if (payload.name.length > CONTACT_LIMITS.nameMax) {
        errors.name = `Name must be ${CONTACT_LIMITS.nameMax} characters or fewer.`;
    }

    if (!payload.email) {
        errors.email = "Please enter your email address.";
    } else if (
        payload.email.length > CONTACT_LIMITS.emailMax ||
        !EMAIL_PATTERN.test(payload.email)
    ) {
        errors.email = "Please enter a valid email address.";
    }

    if (!payload.message) {
        errors.message = "Please enter a message.";
    } else if (payload.message.length < CONTACT_LIMITS.messageMin) {
        errors.message = `Message must be at least ${CONTACT_LIMITS.messageMin} characters.`;
    } else if (payload.message.length > CONTACT_LIMITS.messageMax) {
        errors.message = `Message must be ${CONTACT_LIMITS.messageMax} characters or fewer.`;
    }

    return {
        valid: Object.keys(errors).length === 0,
        errors,
    };
}
