import Link from "next/link";

export function Flower({ size = 38 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="currentColor" aria-hidden="true">
      {Array.from({ length: 12 }, (_, i) => (
        <path key={i} transform={`rotate(${i * 30} 24 24)`} d="M24 1Q32 7 24 18Q16 7 24 1Z" />
      ))}
      <circle cx="24" cy="24" r="5" />
    </svg>
  );
}

export default function Brand({ onClick }) {
  return <Link className="brand" href="/" onClick={onClick}>
    <Flower size={42} /><span>Utsav <em>Darshan</em></span>
  </Link>;
}
