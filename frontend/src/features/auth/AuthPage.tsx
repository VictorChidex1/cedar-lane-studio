import { useEffect, useState, type FormEvent } from "react";
import { FirebaseError } from "firebase/app";
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  updateProfile,
  type User,
} from "firebase/auth";
import { ArrowUpRight, Eye, EyeOff } from "lucide-react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router";
import { LoadingState } from "../../components/ui/StatusPanel";
import { auth } from "../../lib/firebase";
import { ensureProfile } from "../../lib/accountApi";
import "./AuthPage.css";

type AuthMode = "login" | "register";

type AuthPageProps = {
  mode: AuthMode;
};

function getAuthErrorMessage(error: unknown) {
  if (!(error instanceof FirebaseError)) {
    return "We couldn’t complete that request. Please try again.";
  }

  switch (error.code) {
    case "auth/email-already-in-use":
      return "An account already uses this email. Try signing in instead.";
    case "auth/invalid-email":
      return "Enter a valid email address.";
    case "auth/invalid-credential":
    case "auth/user-not-found":
    case "auth/wrong-password":
      return "That email and password combination wasn’t recognized.";
    case "auth/weak-password":
      return "Choose a stronger password and try again.";
    case "auth/too-many-requests":
      return "Too many attempts were made. Wait a moment, then try again.";
    case "auth/network-request-failed":
      return "We couldn’t reach the sign-in service. Check your connection and try again.";
    case "auth/operation-not-allowed":
      return "Email and password sign-in isn’t enabled for this Firebase project.";
    case "auth/user-disabled":
      return "This account is disabled. Please contact Cedar Lane Studio.";
    default:
      return "We couldn’t complete that request. Please try again.";
  }
}

function getSafeNextPath(candidate: string | null) {
  if (!candidate) return "/appointments";

  try {
    const destination = new URL(candidate, window.location.origin);
    if (destination.origin !== window.location.origin) return "/appointments";
    return `${destination.pathname}${destination.search}${destination.hash}`;
  } catch {
    return "/appointments";
  }
}

function getAuthModePath(mode: AuthMode, next: string | null) {
  const query = next ? `?${new URLSearchParams({ next }).toString()}` : "";
  return `/${mode}${query}`;
}

type PasswordInputProps = {
  autoComplete: string;
  id: string;
  label: string;
  minLength?: number;
  name: string;
  placeholder: string;
  toggleNoun: string;
};

function PasswordInput({
  autoComplete,
  id,
  label,
  minLength,
  name,
  placeholder,
  toggleNoun,
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);

  return (
    <>
      <label htmlFor={id}>{label}</label>
      <div className="auth-password-field">
        <input
          autoComplete={autoComplete}
          id={id}
          minLength={minLength}
          name={name}
          placeholder={placeholder}
          required
          type={visible ? "text" : "password"}
        />
        <button
          aria-label={visible ? `Hide ${toggleNoun}` : `Show ${toggleNoun}`}
          className="auth-password-field__toggle"
          onClick={() => setVisible((current) => !current)}
          type="button"
        >
          {visible ? (
            <EyeOff aria-hidden="true" size={18} />
          ) : (
            <Eye aria-hidden="true" size={18} />
          )}
        </button>
      </div>
    </>
  );
}

export function AuthPage({ mode }: AuthPageProps) {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showResetForm, setShowResetForm] = useState(false);
  const [displayNameSaveFailed, setDisplayNameSaveFailed] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const nextPath = getSafeNextPath(searchParams.get("next"));

  useEffect(() => {
    return onAuthStateChanged(
      auth,
      (currentUser) => {
        setUser(currentUser);
        setAuthReady(true);
      },
      () => setAuthReady(true),
    );
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setStatusMessage("");

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");

    if (mode === "register") {
      const name = String(formData.get("name") ?? "").trim();
      const confirmPassword = String(formData.get("confirmPassword") ?? "");

      if (password !== confirmPassword) {
        setErrorMessage("The passwords don’t match yet.");
        return;
      }

      setIsSubmitting(true);
      try {
        const credential = await createUserWithEmailAndPassword(
          auth,
          email,
          password,
        );

        try {
          await updateProfile(credential.user, { displayName: name });
        } catch {
          setDisplayNameSaveFailed(true);
          setStatusMessage(
            "Your account was created, but we couldn’t save your name to the account profile.",
          );
          return;
        }

        await ensureProfile(name).catch(() => undefined);
        navigate(nextPath, { replace: true });
      } catch (error) {
        setErrorMessage(getAuthErrorMessage(error));
      } finally {
        setIsSubmitting(false);
      }

      return;
    }

    setIsSubmitting(true);
    try {
      const credential = await signInWithEmailAndPassword(auth, email, password);
      await ensureProfile(credential.user.displayName ?? undefined).catch(() => undefined);
      navigate(nextPath, { replace: true });
    } catch (error) {
      setErrorMessage(getAuthErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handlePasswordReset(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setStatusMessage("");
    setIsSubmitting(true);

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "").trim();

    try {
      await sendPasswordResetEmail(auth, email);
      setStatusMessage(
        "If an account matches that email, a password reset link has been sent.",
      );
    } catch (error) {
      setErrorMessage(getAuthErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  if (!authReady) {
    return (
      <div className="page-content auth-page auth-page--loading">
        <LoadingState label="Checking your Cedar Lane account…" />
      </div>
    );
  }

  if (user && !isSubmitting && !displayNameSaveFailed) {
    return <Navigate to={nextPath} replace />;
  }

  const isRegistering = mode === "register";
  const isResetting = showResetForm && !isRegistering;

  return (
    <div className="page-content auth-page">
      <section className="auth-page__intro" aria-labelledby="auth-page-title">
        <p className="eyebrow">
          {isRegistering ? "A WARM WELCOME" : "YOUR CEDAR LANE ACCOUNT"}
        </p>
        <h1 id="auth-page-title">
          {isRegistering
            ? "Make a little room for you."
            : "Your next visit is close."}
        </h1>
        <p>
          {isRegistering
            ? "Create an account to keep your Cedar Lane appointments and details together."
            : "Sign in to keep your appointments and Cedar Lane details close at hand."}
        </p>
        <div className="auth-page__note">
          <span aria-hidden="true">✳</span>
          Thoughtful care, at your own pace.
        </div>
      </section>

      <section className="auth-card" aria-labelledby="auth-card-title">
        <div className="auth-card__heading">
          <p className="eyebrow">
            {isResetting
              ? "ACCOUNT RECOVERY"
              : isRegistering
                ? "CREATE YOUR ACCOUNT"
                : "WELCOME BACK"}
          </p>
          <h2 id="auth-card-title">
            {isResetting
              ? "Reset your password"
              : isRegistering
                ? "Join Cedar Lane"
                : "Sign in"}
          </h2>
          <p>
            {isResetting
              ? "We’ll email you a link to choose a new password."
              : isRegistering
                ? "A few details are all you need to get started."
                : "Enter your details to continue to your account."}
          </p>
        </div>

        {displayNameSaveFailed ? (
          <div className="auth-message auth-message--success" role="status">
            <p>{statusMessage}</p>
            <Link className="button button--primary" to={nextPath}>
              Continue to your account <ArrowUpRight aria-hidden="true" size={17} />
            </Link>
          </div>
        ) : isResetting ? (
          <form className="auth-form" onSubmit={handlePasswordReset}>
            <label htmlFor="auth-email">Email address</label>
            <input
              autoComplete="email"
              autoFocus
              id="auth-email"
              name="email"
              placeholder="you@example.com"
              required
              type="email"
            />
            {errorMessage ? (
              <p className="auth-message auth-message--error" role="alert">
                {errorMessage}
              </p>
            ) : null}
            {statusMessage ? (
              <p className="auth-message auth-message--success" role="status">
                {statusMessage}
              </p>
            ) : null}
            <button
              className="button button--primary auth-form__submit"
              disabled={isSubmitting}
              type="submit"
            >
              {isSubmitting ? "Sending link…" : "Send reset link"}
              <ArrowUpRight aria-hidden="true" size={17} />
            </button>
            <button
              className="auth-text-button"
              onClick={() => {
                setShowResetForm(false);
                setErrorMessage("");
                setStatusMessage("");
              }}
              type="button"
            >
              Back to sign in
            </button>
          </form>
        ) : (
          <form className="auth-form" onSubmit={handleSubmit}>
            {isRegistering ? (
              <>
                <label htmlFor="auth-name">Full name</label>
                <input
                  autoComplete="name"
                  autoFocus
                  id="auth-name"
                  maxLength={100}
                  minLength={2}
                  name="name"
                  placeholder="Your name"
                  required
                  type="text"
                />
              </>
            ) : null}

            <label htmlFor="auth-email">Email address</label>
            <input
              autoComplete="email"
              autoFocus={!isRegistering}
              id="auth-email"
              maxLength={254}
              name="email"
              placeholder="you@example.com"
              required
              type="email"
            />

            <PasswordInput
              autoComplete={isRegistering ? "new-password" : "current-password"}
              id="auth-password"
              label="Password"
              minLength={isRegistering ? 8 : undefined}
              name="password"
              placeholder={isRegistering ? "At least 8 characters" : "Your password"}
              toggleNoun="password"
            />

            {isRegistering ? (
              <PasswordInput
                autoComplete="new-password"
                id="auth-confirm-password"
                label="Confirm password"
                minLength={8}
                name="confirmPassword"
                placeholder="Enter your password again"
                toggleNoun="confirm password"
              />
            ) : null}

            {errorMessage ? (
              <p className="auth-message auth-message--error" role="alert">
                {errorMessage}
              </p>
            ) : null}
            {statusMessage ? (
              <p className="auth-message auth-message--success" role="status">
                {statusMessage}
              </p>
            ) : null}

            <button
              className="button button--primary auth-form__submit"
              disabled={isSubmitting}
              type="submit"
            >
              {isSubmitting
                ? isRegistering
                  ? "Creating account…"
                  : "Signing in…"
                : isRegistering
                  ? "Create account"
                  : "Sign in"}
              <ArrowUpRight aria-hidden="true" size={17} />
            </button>

            {!isRegistering ? (
              <button
                className="auth-text-button auth-form__forgot"
                onClick={() => {
                  setShowResetForm(true);
                  setErrorMessage("");
                  setStatusMessage("");
                }}
                type="button"
              >
                Forgot your password?
              </button>
            ) : null}
          </form>
        )}

        {!displayNameSaveFailed && !isResetting ? (
          <p className="auth-card__switch">
            {isRegistering ? "Already have an account?" : "New to Cedar Lane?"}{" "}
            <Link
              to={getAuthModePath(
                isRegistering ? "login" : "register",
                searchParams.get("next"),
              )}
            >
              {isRegistering ? "Sign in" : "Create an account"}
            </Link>
          </p>
        ) : null}
      </section>
    </div>
  );
}
