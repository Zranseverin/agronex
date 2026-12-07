import { z } from 'zod';

// Règle provisoire à aligner avec le futur backend.
export const resetPasswordSchema = z.object({
  password: z.string().min(8, 'Utilisez au moins 8 caractères.'),
  password_confirmation: z.string().min(1, 'Confirmez votre mot de passe.'),
}).refine(values => values.password === values.password_confirmation, {
  message: 'Les mots de passe ne correspondent pas.',
  path: ['password_confirmation'],
});
