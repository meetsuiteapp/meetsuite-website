export function passwordScore(password: string): number {
    let score = 0;
    if (password.length >= 8) score++;
    if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++;
    if (/\d/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;
    return password.length < 8 ? Math.min(score, 1) : score;
}

export function passwordStrengthLabel(score: number): string {
    return ['Use 8 or more characters', 'Weak', 'Fair', 'Good', 'Strong'][score] ?? 'Use 8 or more characters';
}

export function passwordMeetsSignupRules(password: string): boolean {
    return password.length >= 8 && passwordScore(password) >= 2;
}