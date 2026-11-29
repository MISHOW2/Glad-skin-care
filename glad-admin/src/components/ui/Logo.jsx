// Text wordmark placeholder. To use your real logo, drop it in src/assets/ and
// replace the contents of this component with an <img src={logo} alt="Glad Skincare" />.

export default function Logo({ size = 'md' }) {
  return (
    <div className={`logo logo--${size}`} aria-label="Glad Skincare">
      <span className="logo__script">Glad</span>
      <span className="logo__sub">SKINCARE</span>
    </div>
  );
}
