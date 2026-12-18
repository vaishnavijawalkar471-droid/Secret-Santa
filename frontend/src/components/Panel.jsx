import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export function Panel({ title, subtitle, children }) {
  return (
    <section className="panel">
      <div className="panel-head">
        <div>
          <h2>{title}</h2>
          {subtitle && <p>{subtitle}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

export function PageIntro({ eyebrow, title, description }) {
  return (
    <div className="page-intro">
      <Link to="/" className="back-home-btn">
        <ArrowLeft size={14} />
        <span>Back to home</span>
      </Link>
      <div className="eyebrow">{eyebrow}</div>
      <h1>{title}</h1>
      <p>{description}</p>
    </div>
  );
}
