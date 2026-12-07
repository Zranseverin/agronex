import ImageCarousel from '../common/ImageCarousel';
import cacaoImage from '../../assets/cacao.webp';
import Logo from '../common/Logo';
import cafeImage from '../../assets/cafe.webp';

export default function AuthLayout({ children }) {
  return (
    <main id="main" className="min-h-svh bg-neutral-100 text-slate-900">
      <ImageCarousel background images={[
        { src: cacaoImage, alt: 'Cabosses de cacao mûres sur un cacaoyer' },
        { src: cafeImage, alt: 'Cerises de café rouges sur une branche de caféier' },
      ]}>
        <section aria-label="Connexion" className="auth-screen relative z-10 flex min-h-svh min-w-0 items-center justify-center px-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[calc(5.5rem+env(safe-area-inset-bottom))] sm:px-6 sm:pt-8 sm:pb-24">
          <div className="auth-card w-full min-w-0 max-w-[412px] rounded-xl border border-neutral-200 bg-white px-5 py-6 shadow-xl sm:px-9 sm:py-10">
            <div className="mb-5 flex justify-center"><Logo className="-translate-x-10" /></div>
            {children}
          </div>
        </section>
      </ImageCarousel>
    </main>
  );
}




