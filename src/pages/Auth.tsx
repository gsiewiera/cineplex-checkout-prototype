import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Wordmark } from '../components/Layout';
import { IconApple, IconChevronRight, IconEye, IconGoogle } from '../components/Icons';
import { useStore } from '../state/store';
import { LSI_TEST } from '../data/live';
import { lsiLogin } from '../data/lsiOrder';

type AuthState = { returnTo?: string; reason?: 'show' | 'cart'; prevTotal?: number } | null;

function useReturnTo() {
  const location = useLocation();
  return ((location.state as AuthState)?.returnTo) ?? '/my-account';
}

function useAuthState() {
  return (useLocation().state as AuthState) ?? {};
}

export function Login() {
  const { login, loginExternal, continueAsGuest } = useStore();
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const returnTo = useReturnTo();
  const st = useAuthState();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (LSI_TEST) {
      // real login on the LSI test server; the token stays in this browser tab
      setBusy(true);
      try {
        const u = await lsiLogin(email.trim(), password);
        loginExternal({ email: u.email, firstName: u.firstName, lastName: u.lastName });
      } catch (err) {
        setError(`Anmeldung fehlgeschlagen: ${(err as Error).message}`);
        setBusy(false);
        return;
      }
    } else if (!login(email, password)) {
      setError('E-Mail-Adresse oder Passwort ist falsch.');
      return;
    }
    // Coming from the guest cart: the cart recalculates the conditions for the customer.
    navigate(returnTo, { replace: true, state: st.reason === 'cart' ? { recalculated: true, prevTotal: st.prevTotal } : null });
  };

  const social = (provider: string) => setError(`${provider}-Anmeldung ist im Prototyp nicht verfügbar.`);

  return (
    <div className="auth">
      <Wordmark />
      <h1>Anmelden</h1>
      {st.reason && (
        <div className="auth-hint">
          {st.reason === 'cart'
            ? 'Melde dich an: Wir berechnen deine Bestellung mit deinen Kundenpreisen neu und zeigen dir deine Gutscheine. Deine Plätze und Snacks bleiben reserviert.'
            : 'Melde dich jetzt an und nutze deine Kundenpreise, deine Gutscheine und sammle PLUS-Punkte. Ohne Konto kannst du auch als Gast buchen.'}
        </div>
      )}
      <form onSubmit={submit}>
        <div className="in">
          <input type="email" placeholder="Deine E-Mail-Adresse" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" />
        </div>
        <div className="in">
          <input type={show ? 'text' : 'password'} placeholder="Dein Passwort" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
          <button type="button" className="eye" onClick={() => setShow((s) => !s)} aria-label="Passwort anzeigen"><IconEye /></button>
        </div>
        {error && <div className="err">{error}</div>}
        <button className="btn blue" type="submit" disabled={busy}>{busy ? 'Anmelden …' : 'Anmelden'}</button>
        <div className="row">
          <label><input type="checkbox" /> Angemeldet bleiben?</label>
          <span>Passwort vergessen?</span>
        </div>
        <div className="neu">
          <Link to="/register" state={{ ...st, returnTo }}>Du bist Neukunde? Jetzt Registrieren</Link>
          <IconChevronRight size={22} />
        </div>
        <button type="button" className="btn grey" onClick={() => social('Google')}><IconGoogle /> Anmelden mit Google</button>
        <button type="button" className="btn grey" onClick={() => social('Apple')}><IconApple /> Anmelden mit Apple</button>
        <button
          type="button"
          className="btn grey"
          onClick={() => {
            continueAsGuest();
            navigate(returnTo, { replace: true });
          }}
        >
          Als Gast fortfahren
        </button>
        <p style={{ fontSize: 12, color: '#888', textAlign: 'center', marginTop: 18 }}>
          {LSI_TEST ? 'LSI Test: Anmeldung mit einem Konto des LSI-Testservers.' : 'Demo-Konto: demo@example.com / demo1234'}
        </p>
      </form>
      <div className="foot"><span>Datenschutzerklärung</span><span>AGB</span><span>Impressum</span></div>
    </div>
  );
}

export function Register() {
  const { register } = useStore();
  const navigate = useNavigate();
  const returnTo = useReturnTo();
  const st = useAuthState();
  const [f, setF] = useState({ firstName: '', lastName: '', email: '', password: '' });
  const [error, setError] = useState('');

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!f.firstName || !f.lastName || !/^\S+@\S+\.\S+$/.test(f.email) || f.password.length < 8) {
      setError('Bitte fülle alle Felder aus (Passwort mind. 8 Zeichen).');
      return;
    }
    const err = register(f);
    if (err) { setError(err); return; }
    navigate(returnTo, { replace: true, state: st.reason === 'cart' ? { recalculated: true, prevTotal: st.prevTotal } : null });
  };

  const field = (k: keyof typeof f, ph: string, type = 'text') => (
    <div className="in"><input type={type} placeholder={ph} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></div>
  );

  return (
    <div className="auth">
      <Wordmark />
      <h1>Registrieren</h1>
      <form onSubmit={submit}>
        {field('firstName', 'Vorname')}
        {field('lastName', 'Nachname')}
        {field('email', 'Deine E-Mail-Adresse', 'email')}
        {field('password', 'Passwort wählen', 'password')}
        {error && <div className="err">{error}</div>}
        <button className="btn blue" type="submit" style={{ marginTop: 10 }}>Konto erstellen</button>
        <div className="neu" style={{ marginTop: 20 }}>
          <Link to="/auth" state={{ ...st, returnTo }}>Du hast schon ein Konto? Anmelden</Link>
          <IconChevronRight size={22} />
        </div>
      </form>
      <div className="foot"><span>Datenschutzerklärung</span><span>AGB</span><span>Impressum</span></div>
    </div>
  );
}
