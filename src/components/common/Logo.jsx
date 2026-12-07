import logoImage from '../../assets/logo-agronex.png';

export default function Logo({ className = '' }) {
  return <img src={logoImage} alt="AGRONEX" width={280} height={337} className={`h-auto w-20 shrink-0 object-contain sm:w-24 ${className}`} />;
}
