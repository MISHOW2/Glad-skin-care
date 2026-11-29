import { Link } from 'react-router-dom';

// variant: 'primary' | 'outline' | 'ghost' | 'link'      size: 'md' | 'sm'
// Pass `to` to render a router link instead of a <button>.
export default function Button({
  variant = 'primary',
  size = 'md',
  to,
  block = false,
  loading = false,
  className = '',
  children,
  ...rest
}) {
  const classes = `btn btn--${variant} btn--${size} ${block ? 'btn--block' : ''} ${className}`;

  if (to) {
    return (
      <Link to={to} className={classes} {...rest}>
        {children}
      </Link>
    );
  }
  return (
    <button className={classes} disabled={loading || rest.disabled} {...rest}>
      {loading ? 'Please wait…' : children}
    </button>
  );
}
