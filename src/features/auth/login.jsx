import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight, Eye, EyeOff } from 'lucide-react';
import Button from '../../components/ui/Button';
import Alert from '../../components/ui/Alert';
import Input from '../../components/ui/Input';
import { ApiError } from '../../api/errors';
import { loginSchema } from './schemas/login.schema';
import { authApi } from './api/auth.api';

function errorMessage(error) {
  if (!(error instanceof ApiError)) return 'Une erreur inattendue est survenue.';
  if (!error.response) return 'Connexion au serveur impossible. Vérifiez votre réseau.';
  if (error.response.status === 401 || error.response.status === 422) return 'Adresse e-mail ou mot de passe incorrect.';
  if (error.response.status === 429) return 'Trop de tentatives. Réessayez plus tard.';
  return 'La connexion a échoué. Veuillez réessayer.';
}

export default function LoginForm() {
  const [visible, setVisible] = useState(false);
  const [serverError, setServerError] = useState('');
  const navigate = useNavigate();
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '', remember: false },
  });

  async function onSubmit(values) {
    setServerError('');
    try {
      await authApi.login(values);
      // Ne pas considérer la session valide sans confirmation du serveur.
      await authApi.me();
      navigate('/dashboard', { replace: true });
    } catch (error) {
      setServerError(errorMessage(error));
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      {serverError && <Alert>{serverError}</Alert>}
      <Input id="email" label={<>Adresse email <span className="text-brand">*</span></>} required type="email" autoComplete="username" placeholder="nom@exemple.com" error={errors.email?.message} className="min-h-12 rounded-md border-neutral-300 bg-brand-soft text-base focus:border-brand focus:outline-brand" {...register('email')} />
      <div>
        <label htmlFor="password" className="mb-2 block text-sm font-semibold text-slate-700">Mot de passe <span className="text-brand">*</span></label>
        <div className="relative">
          <Input id="password" required type={visible ? 'text' : 'password'} autoComplete="current-password" placeholder="Votre mot de passe" error={errors.password?.message} className="min-h-12 rounded-md border-neutral-300 bg-brand-soft pr-12 text-base focus:border-brand focus:outline-brand" {...register('password')} />
          <button type="button" onClick={() => setVisible(value => !value)} aria-label={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'} aria-pressed={visible} className="absolute top-0.5 right-1 flex h-11 w-11 cursor-pointer items-center justify-center rounded-md text-slate-500 focus-visible:outline-2 focus-visible:outline-brand">{visible ? <EyeOff aria-hidden="true" size={19} /> : <Eye aria-hidden="true" size={19} />}</button>
        </div>
      </div>
      <div className="flex justify-end">
        <Link to="/mot-de-passe-oublie" className="inline-flex min-h-11 items-center text-right text-sm text-brand hover:underline focus-visible:outline-2 focus-visible:outline-brand">Mot de passe oublié ?</Link>
      </div>
      <Button loading={isSubmitting} type="submit" className="min-h-12 w-full rounded-md bg-brand text-sm hover:bg-brand-dark focus-visible:outline-brand">
        {isSubmitting ? 'Connexion en cours...' : <>Se connecter <ArrowRight aria-hidden="true" size={17} /></>}
      </Button>
    </form>
  );
}

