import { SOURCE_URL } from "./Brand";
import "./summits.css";

/** Mountain-range footer in currentColor ink with four named peaks. */
export function SummitsFooter() {
  const base = import.meta.env.BASE_URL;
  return (
    <footer className="summits site-summits" aria-label="Site footer">
      <div className="summits-view">
        <div className="summits-range" aria-hidden="true" />
        <ul>
          <li>
            <a href={`${base}app/`}>App</a>
          </li>
          <li>
            <a href={`${base}privacy/`}>Privacy</a>
          </li>
          <li>
            <a href={SOURCE_URL}>Source</a>
          </li>
          <li>
            <a href={`${base}THIRD_PARTY_NOTICES.txt`}>Notices</a>
          </li>
        </ul>
      </div>
    </footer>
  );
}
