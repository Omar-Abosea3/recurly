import AuthButton from "@/src/components/auth/AuthButton";
import AuthField from "@/src/components/auth/AuthField";
import AuthScreen from "@/src/components/auth/AuthScreen";
import {
  extractErrorMessage,
  getFieldError,
  getGlobalError,
  normalizeEmail,
  validateCode,
  validateEmail,
  validatePassword,
} from "@/lib/auth";
import { useAuth, useSignUp } from "@clerk/expo";
import { Link, type Href, useRouter } from "expo-router";
import { useMemo, useRef, useState } from "react";
import { posthog } from "@/src/lib/posthog";
import { appLogger } from "@/src/lib/logger";
import { Text, View } from "react-native";

export default function SignUp() {
  const { signUp, errors, fetchStatus } = useSignUp();
  const { isSignedIn } = useAuth();
  const router = useRouter();

  const [emailAddress, setEmailAddress] = useState("");
  const [submittedEmailAddress, setSubmittedEmailAddress] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [code, setCode] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    emailAddress?: string;
    password?: string;
    confirmPassword?: string;
    code?: string;
  }>({});
  const [pendingVerification, setPendingVerification] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const passwordRef = useRef<any>(null);
  const confirmPasswordRef = useRef<any>(null);
  const codeRef = useRef<any>(null);
  const navigatedRef = useRef(false);

  const busy = submitting || fetchStatus === "fetching";

  const emailError =
    fieldErrors.emailAddress || getFieldError(errors, "emailAddress") || getFieldError(errors, "identifier");
  const passwordError = fieldErrors.password || getFieldError(errors, "password");
  const confirmPasswordError = fieldErrors.confirmPassword;
  const codeError = fieldErrors.code || getFieldError(errors, "code");

  const globalError = useMemo(() => formError || getGlobalError(errors), [formError, errors]);

  const navigateAfterAuth = async () => {
    if (navigatedRef.current) return;
    navigatedRef.current = true;
    // replace keeps the auth screens out of the back stack.
    router.replace("/(tabs)" as Href);
  };

  const finalizeSignUp = async () => {
    const { error } = await signUp.finalize({
      navigate: async () => {
        await navigateAfterAuth();
      },
    });

    if (error) {
      navigatedRef.current = false;
      setFormError(extractErrorMessage(error));
      return;
    }

    posthog?.capture("user_signed_up");
    appLogger.info("sign-up completed");

    // Fallback in case the navigate callback is not invoked on native.
    await navigateAfterAuth();
  };

  const onCreateAccount = async () => {
    if (busy) return;
    setFormError(null);

    const nextErrors: typeof fieldErrors = {};
    const emailValidation = validateEmail(emailAddress);
    const passwordValidation = validatePassword(password);
    if (emailValidation) nextErrors.emailAddress = emailValidation;
    if (passwordValidation) nextErrors.password = passwordValidation;
    if (!confirmPassword) nextErrors.confirmPassword = "Please confirm your password.";
    else if (password !== confirmPassword) nextErrors.confirmPassword = "Passwords do not match.";

    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    const normalizedEmail = normalizeEmail(emailAddress);
    try {
      const { error } = await signUp.password({
        emailAddress: normalizedEmail,
        password,
      });

      if (error) {
        setFormError(extractErrorMessage(error));
        return;
      }

      const { error: sendError } = await signUp.verifications.sendEmailCode();
      if (sendError) {
        setFormError(extractErrorMessage(sendError));
        return;
      }

      setSubmittedEmailAddress(normalizedEmail);
      setPendingVerification(true);
      setFormError(null);
    } catch (err) {
      setFormError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const onVerifyPress = async () => {
    if (busy) return;
    setFormError(null);

    const codeValidation = validateCode(code);
    setFieldErrors((prev) => ({ ...prev, code: codeValidation }));
    if (codeValidation) return;

    setSubmitting(true);
    try {
      const { error } = await signUp.verifications.verifyEmailCode({
        code: code.trim(),
      });
      if (error) {
        setFormError(extractErrorMessage(error));
        return;
      }

      if (signUp.status === "complete") {
        await finalizeSignUp();
        return;
      }

      // Some setups may require additional fields; surface a clear message.
      if (signUp.status === "missing_requirements") {
        const missing = signUp.missingFields?.join(", ");
        setFormError(
          missing
            ? `Your account needs a bit more info (${missing}). Please update your details and try again.`
            : "Your account needs a bit more info before it can be finished. Please review your details.",
        );
        return;
      }

      setFormError("We couldn't complete your account setup. Please try again.");
    } catch (err) {
      setFormError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const onResendCode = async () => {
    if (busy) return;
    setFormError(null);
    setSubmitting(true);
    try {
      const { error } = await signUp.verifications.sendEmailCode();
      if (error) {
        setFormError(extractErrorMessage(error));
        return;
      }
    } catch (err) {
      setFormError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const onStartOver = async () => {
    if (busy) return;
    setSubmitting(true);
    try {
      // Clears the local sign-up state so the user can change their details.
      await signUp.reset();
    } catch {
      // Still clear local UI state if reset fails.
    } finally {
      navigatedRef.current = false;
      setPendingVerification(false);
      setSubmittedEmailAddress("");
      setCode("");
      setPassword("");
      setConfirmPassword("");
      setFieldErrors({});
      setFormError(null);
      setSubmitting(false);
    }
  };

  if (signUp.status === "complete" || isSignedIn) {
    return null;
  }

  const showVerification =
    pendingVerification ||
    (signUp.status === "missing_requirements" &&
      signUp.unverifiedFields?.includes("email_address") &&
      (signUp.missingFields?.length ?? 0) === 0);

  if (showVerification) {
    return (
      <AuthScreen
        title="Verify your email"
        subtitle={`We sent a 6-digit code to ${signUp.emailAddress || submittedEmailAddress || "your email"}. Enter it to finish creating your account.`}
        footer={
          <View className="auth-link-row">
            <Text className="auth-link-copy">Wrong email?</Text>
            <Text className="auth-link" onPress={onStartOver} accessibilityRole="button">
              Start over
            </Text>
          </View>
        }
      >
        <View className="auth-form">
          {globalError ? (
            <View className="rounded-2xl border border-destructive/20 bg-destructive/5 px-4 py-3">
              <Text className="text-sm font-sans-medium text-destructive">{globalError}</Text>
            </View>
          ) : null}

          <AuthField
            ref={codeRef}
            label="Verification code"
            placeholder="Enter 6-digit code"
            value={code}
            onChangeText={(v) => {
              setCode(v.replace(/[^\d]/g, "").slice(0, 6));
              if (fieldErrors.code) setFieldErrors((p) => ({ ...p, code: undefined }));
            }}
            keyboardType="number-pad"
            textContentType="oneTimeCode"
            autoComplete="one-time-code"
            maxLength={6}
            error={codeError}
            returnKeyType="done"
            onSubmitEditing={onVerifyPress}
          />

          <AuthButton
            label="Create account"
            onPress={onVerifyPress}
            loading={busy}
            disabled={busy || code.trim().length < 6}
          />
          <AuthButton label="Resend code" onPress={onResendCode} disabled={busy} variant="secondary" />
        </View>

        {/* Required for web sign-up flows when bot protection is enabled; harmless on native */}
        <View nativeID="clerk-captcha" />
      </AuthScreen>
    );
  }

  return (
    <AuthScreen
      title="Create your account"
      subtitle="Start tracking every subscription in one calm, clear place."
      footer={
        <View className="auth-link-row">
          <Text className="auth-link-copy">Already have an account?</Text>
          <Link href="/(auth)/sign-in" asChild>
            <Text className="auth-link">Sign in</Text>
          </Link>
        </View>
      }
    >
      <View className="auth-form">
        {globalError ? (
          <View className="rounded-2xl border border-destructive/20 bg-destructive/5 px-4 py-3">
            <Text className="text-sm font-sans-medium text-destructive">{globalError}</Text>
          </View>
        ) : null}

        <AuthField
          label="Email address"
          placeholder="you@example.com"
          value={emailAddress}
          onChangeText={(v) => {
            setEmailAddress(v);
            if (fieldErrors.emailAddress) setFieldErrors((p) => ({ ...p, emailAddress: undefined }));
          }}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          textContentType="emailAddress"
          autoComplete="email"
          error={emailError}
          returnKeyType="next"
          onSubmitEditing={() => passwordRef.current?.focus()}
        />

        <AuthField
          ref={passwordRef}
          label="Password"
          placeholder="At least 8 characters"
          value={password}
          onChangeText={(v) => {
            setPassword(v);
            if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: undefined }));
          }}
          secureTextEntry={!showPassword}
          textContentType="newPassword"
          autoComplete="password-new"
          error={passwordError}
          returnKeyType="next"
          onSubmitEditing={() => confirmPasswordRef.current?.focus()}
        />

        <AuthField
          ref={confirmPasswordRef}
          label="Confirm password"
          placeholder="Re-enter your password"
          value={confirmPassword}
          onChangeText={(v) => {
            setConfirmPassword(v);
            if (fieldErrors.confirmPassword) setFieldErrors((p) => ({ ...p, confirmPassword: undefined }));
          }}
          secureTextEntry={!showPassword}
          textContentType="newPassword"
          autoComplete="password-new"
          error={confirmPasswordError}
          returnKeyType="done"
          onSubmitEditing={onCreateAccount}
        />

        <Text
          onPress={() => setShowPassword((s) => !s)}
          accessibilityRole="button"
          className="self-end -mt-1 text-sm font-sans-semibold text-accent"
        >
          {showPassword ? "Hide passwords" : "Show passwords"}
        </Text>

        <AuthButton
          label="Continue"
          onPress={onCreateAccount}
          loading={busy}
          disabled={busy || !emailAddress.trim() || !password || !confirmPassword}
        />

        <Text className="text-center text-xs font-sans-medium text-muted-foreground">
          By continuing, you agree to keep your account secure.
        </Text>
      </View>

      {/* Required for web sign-up flows when bot protection is enabled; harmless on native */}
      <View nativeID="clerk-captcha" />
    </AuthScreen>
  );
}
