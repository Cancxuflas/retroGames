import type { Program } from './registry';

export const Icon = ({ program }: { program: Program }) => (
  <svg className="icon" viewBox="0 0 24 24" aria-hidden="true" style={{ background: program.color }}>
    <path d={program.icon} />
  </svg>
);
