import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, Mail } from 'lucide-react';
import AuthLayout from '../../components/layout/AuthLayout';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import Alert from '../../components/ui/Alert';
import { loginSchema } from './schemas/login.schema';
import { authApi } from './api/auth.api';

const schema = loginSchema.pick({ email: true });

export default function ForgotPasswordPage() {
  const [sent, setSent] = useState(false);
  const [serverError, setServerError] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { email: '' },
  });

  async function onSubmit(values) {
    setServerError('');
    try {
      await authApi.forgotPassword(values);
      setSent(true);
    } catch (error) {
      setServerError(error.response?.status === 429
        ? 'Trop de demandes. Réessayez plus tard.'
        : 'Impossible d’envoyer la demande. Veuillez réessayer plus tard.');
    }
  }

  return (
    <AuthLayout>
      <h1 className="text-2xl font-semibold tracking-tight text-brand-dark">Mot de passe oublié ?</h1>
      <p className="mt-4 mb-7 text-sm leading-6 text-slate-600">Saisissez votre adresse e-mail pour recevoir un lien de réinitialisation.</p>
      {sent ? (
        <div role="status" className="rounded-lg border border-accent bg-accent-soft p-4 text-sm leading-6 text-brand-dark">
          <Mail aria-hidden="true" className="mb-3 h-6 w-6" />
          Si un compte correspond à cette adresse, vous recevrez un e-mail avec les instructions. Pensez à vérifier vos courriers indésirables.
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6">
          {serverError && <Alert>{serverError}</Alert>}
          <Input id="recovery-email" label="Adresse e-mail" type="email" autoComplete="email" required placeholder="nom@exemple.com" error={errors.email?.message} className="min-h-12 rounded-md border-neutral-300 bg-brand-soft text-base focus:border-brand focus:outline-brand" {...register('email')} />
          <Button type="submit" loading={isSubmitting} className="min-h-12 w-full rounded-md bg-brand text-sm hover:bg-brand-dark focus-visible:outline-brand">{isSubmitting ? 'Envoi en cours…' : 'Envoyer le lien'}</Button>
        </form>
      )}
      <Link to="/login" className="mt-6 flex min-h-11 items-center justify-center gap-2 rounded-md text-sm text-brand hover:underline focus-visible:outline-2 focus-visible:outline-brand"><ArrowLeft aria-hidden="true" size={17} />Retour à la connexion</Link>
      <p className="mt-6 text-center text-xs leading-6 text-slate-500">Besoin d’aide ? Contactez votre administrateur.</p>
    </AuthLayout>
  );
}

