import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, CheckCircle } from 'lucide-react';
import AuthLayout from '../../components/layout/AuthLayout';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import Alert from '../../components/ui/Alert';
import { resetPasswordSchema } from './schemas/reset-password.schema';
import { authApi } from './api/auth.api';

const fieldClass = 'min-h-12 rounded-md border-neutral-300 bg-brand-soft text-base focus:border-brand focus:outline-brand';

export default function ResetPasswordPage() {
  const [params, setParams] = useSearchParams();
  const token = params.get('token')?.trim();
  const [visible, setVisible] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [serverError, setServerError] = useState('');
  const [invalidLink, setInvalidLink] = useState(false);
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: '', password_confirmation: '' },
  });

  async function onSubmit(values) {
    if (!token || invalidLink) return;
    setServerError('');
    try {
      await authApi.resetPassword({ token, ...values });
      reset();
      setCompleted(true);
      setParams({}, { replace: true });
    } catch (error) {
      const status = error.response?.status;
      if ([400, 401, 403, 404, 410].includes(status)) {
        setInvalidLink(true);
      } else {
        setServerError(status === 429
          ? 'Trop de tentatives. Réessayez plus tard.'
          : status === 422
            ? 'La demande a été refusée. Vérifiez les mots de passe ou demandez un nouveau lien.'
            : 'La réinitialisation a échoué. Veuillez réessayer plus tard.');
      }
    }
  }

  return (
    <AuthLayout>
      <h1 className="text-2xl font-semibold tracking-tight text-brand-dark">Nouveau mot de passe</h1>
      <p className="mt-3 mb-6 text-sm leading-6 text-slate-600">Choisissez un nouveau mot de passe pour votre compte AGRONEX.</p>
      {completed ? (
        <div role="status" className="rounded-lg border border-accent bg-accent-soft p-4 text-sm leading-6 text-brand-dark">
          <CheckCircle aria-hidden="true" className="mb-3 h-6 w-6" />
          Votre mot de passe a été réinitialisé. Vous pouvez maintenant vous connecter.
        </div>
      ) : !token || invalidLink ? (
        <div className="space-y-4">
          <Alert>Ce lien est absent, invalide ou expiré. Demandez un nouveau lien de réinitialisation.</Alert>
          <Link to="/mot-de-passe-oublie" className="flex min-h-11 items-center justify-center rounded-md text-sm text-brand underline focus-visible:outline-2 focus-visible:outline-brand">Demander un nouveau lien</Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
          {serverError && <Alert>{serverError}</Alert>}
          <Input id="new-password" label="Nouveau mot de passe" required type={visible ? 'text' : 'password'} autoComplete="new-password" hint="Au moins 8 caractères." error={errors.password?.message} className={fieldClass} {...register('password')} />
          <Input id="confirm-password" label="Confirmer le mot de passe" required type={visible ? 'text' : 'password'} autoComplete="new-password" error={errors.password_confirmation?.message} className={fieldClass} {...register('password_confirmation')} />
          <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm text-slate-700"><input type="checkbox" checked={visible} onChange={event => setVisible(event.target.checked)} className="h-5 w-5 accent-brand focus-visible:outline-2 focus-visible:outline-brand" />Afficher les mots de passe</label>
          <Button type="submit" loading={isSubmitting} className="min-h-12 w-full rounded-md bg-brand text-sm hover:bg-brand-dark focus-visible:outline-brand">{isSubmitting ? 'Enregistrement en cours…' : 'Réinitialiser le mot de passe'}</Button>
        </form>
      )}
      <Link to="/login" className="mt-6 flex min-h-11 items-center justify-center gap-2 rounded-md text-sm text-brand hover:underline focus-visible:outline-2 focus-visible:outline-brand"><ArrowLeft aria-hidden="true" size={17} />Retour à la connexion</Link>
    </AuthLayout>
  );
}

