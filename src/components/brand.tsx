import Image from 'next/image';
import Link from 'next/link';

export function Brand({ inverse = false, className = '' }: { inverse?: boolean; className?: string }) {
  return (
    <Link href="/" className={`brand ${className}`} aria-label="DecomLedger home">
      <Image src={inverse ? '/brand/mark-reverse.svg' : '/brand/mark.svg'} alt="" width={32} height={32} />
      DecomLedger
    </Link>
  );
}
