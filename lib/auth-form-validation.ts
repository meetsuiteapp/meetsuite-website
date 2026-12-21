import { passwordMeetsSignupRules } from '@/lib/password-strength';

export function validateProfileName(name: string): string | null {
    if (name.trim().length < 2) {
        return 'Enter your name.';
    }
    return null;
}

export function validateChangePasswordInput(currentPassword: string, newPassword: string): string | null {
    if (!currentPassword) {
        return 'Enter your current password.';
    }
    if (!passwordMeetsSignupRules(newPassword)) {
        return 'Use 8+ characters with a mix of letters and numbers.';
    }
    return null;
}