import { HeaderLogo } from './HeaderLogo';

/** The DEADBEEF♯ title, with the skull next to it on the main menu. */
export function AppHeader({ logo = false }: { logo?: boolean }) {
  return (
    <header className="app-header">
      <div className="app-title">
        <h1 className="logo">
          DEADBEEF<span className="logo-sharp">♯</span>
        </h1>
        <p className="tagline">Music theory trainer</p>
      </div>
      {logo && <HeaderLogo />}
    </header>
  );
}
