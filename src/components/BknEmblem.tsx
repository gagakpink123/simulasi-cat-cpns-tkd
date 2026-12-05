export function BknEmblem({ className = 'w-10 h-10' }: { className?: string }) {
  return (
    <img
      src="/assets/aistudio/logo-cat-2027_8593441b.png"
      alt="Logo CAT TKD 2027"
      className={`${className} object-contain select-none`}
      loading="eager"
    />
  );
}

