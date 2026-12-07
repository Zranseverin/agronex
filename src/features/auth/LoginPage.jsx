import AuthLayout from '../../components/layout/AuthLayout';
import LoginForm from './login';

export default function LoginPage() {
  return (
    <AuthLayout>
      <h1 className="text-center text-2xl font-semibold tracking-tight text-brand-dark">Votre espace agricole</h1>
      <p className="mt-3 text-sm leading-6 sm:mt-4 sm:leading-7 text-slate-500">La plateforme qui connecte producteurs et acheteurs, facilite les financements et sécurise les transactions agricoles.</p>
      <div className="my-5 flex items-center gap-2 whitespace-nowrap text-[11px] sm:my-8 sm:gap-3 text-slate-500"><span className="h-px flex-1 bg-stone-300" />Avec votre adresse email<span className="h-px flex-1 bg-stone-300" /></div>
      <LoginForm />
      <div className="mt-6 text-center text-sm leading-6 sm:mt-8 sm:leading-7"><p className="text-slate-500">Besoin d’un accès ou d’aide ?</p><p className="text-brand">Contactez votre administrateur.</p></div>
      <footer className="mt-6 text-center text-xs sm:mt-10 leading-6 text-slate-500">© {new Date().getFullYear()} AGRONEX. Tous droits réservés.</footer>
    </AuthLayout>
  );
}


