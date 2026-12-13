import { getInitials } from '../utils/formatters';

export default function Avatar({ user, size = 32, title }) {
  const name = user?.name || 'Unassigned';
  const bg = user?.avatarColor || '#4f46e5';

  return (
    <span
      className="avatar"
      title={title || name}
      style={{
        width: size,
        height: size,
        fontSize: Math.max(10, Math.round(size * 0.38)),
        backgroundColor: bg
      }}
    >
      {getInitials(name)}
    </span>
  );
}
