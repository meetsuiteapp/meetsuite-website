import { z } from 'zod';
import { passwordMeetsSignupRules } from '@/lib/password-strength';

const emailSchema = z
    .string()
    .trim()
    .toLowerCase()
    .email({ message: 'Enter a valid email address.' });

export const loginBodySchema = z.object({
    email: emailSchema,
    password: z.string().min(1, { message: 'Enter your password.' }),
    remember: z.boolean().optional(),
    code: z.string().trim().max(12).optional(),
});

export const signupBodySchema = z.object({
    name: z.string().trim().min(2, { message: 'Enter your name.' }),
    email: emailSchema,
    password: z.string().refine(passwordMeetsSignupRules, {
        message: 'Use 8+ characters with a mix of letters and numbers.',
    }),
});

export const forgotBodySchema = z.object({
    email: emailSchema,
});

export const resetPasswordBodySchema = z.object({
    token: z.string().trim().min(1, { message: 'Missing reset token.' }),
    newPassword: z.string().refine(passwordMeetsSignupRules, {
        message: 'Use 8+ characters with a mix of letters and numbers.',
    }),
});

export const verifyEmailQuerySchema = z.object({
    token: z.string().trim().min(1, { message: 'Missing verification token.' }),
});

export function zodErrorMessage(error: z.ZodError): string {
    const first = error.issues[0];
    return first?.message ?? 'Invalid request.';
}