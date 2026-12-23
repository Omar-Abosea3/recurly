import AuthButton from "@/src/components/auth/AuthButton";
import AuthField from "@/src/components/auth/AuthField";
import AuthScreen from "@/src/components/auth/AuthScreen";
import PressableTextToggle from "@/src/components/auth/PressableTextToggle";
import {
  extractErrorMessage,
  getFieldError,
  getGlobalError,
  normalizeEmail,
  validateCode,
  validateEmail,
} from "@/lib/auth";
import { useAuth, useSignIn } from "@clerk/expo";
import { Link, type Href, useRouter } from "expo-router";
import { useMemo, useRef, useState } from "react";
import { posthog } from "@/src/lib/posthog";
import { appLogger } from "@/src/lib/logger";
import { Text, View } from "react-native";

export default function SignIn() {
  const { signIn, errors, fetchStatus } = useSignIn();
  const { isSignedIn } = useAuth();
  const router = useRouter();

  const [emailAddress, setEmailAddress] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ emailAddress?: string; password?: string; code?: string }>({});
  const [pendingSecondFactor, setPendingSecondFactor] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const passwordRef = useRef<any>(null);
  const codeRef = useRef<any>(null);
  const navigatedRef = useRef(false);

  const busy = submitting || fetchStatus === "fetching";

  const emailError = fieldErrors.emailAddress || getFieldError(errors, "identifier") || getFieldError(errors, "emailAddress");
  const passwordError = fieldErrors.password || getFieldError(errors, "password");
  const codeError = fieldErrors.code || getFieldError(errors, "code");

  const globalError = useMemo(() => {
    return formError || getGlobalError(errors);
  }, [formError, errors]);

  const navigateAfterAuth = async () => {
    if (navigatedRef.current) return;
    navigatedRef.current = true;
    // replace keeps the auth screens out of the back stack.
    router.replace("/(tabs)" as Href);
  };

  const finalizeSignIn = async () => {
    const { error } = await signIn.finalize({
      navigate: async () => {
        await navigateAfterAuth();
      },
    });

    if (error) {
      navigatedRef.current = false;
      setFormError(extractErrorMessage(error));
      return false;
    }

    posthog?.capture("user_signed_in", {
      second_factor_used: pendingSecondFactor,
    });
    appLogger.info("sign-in completed", {
      second_factor_used: pendingSecondFactor,
    });

    // Fallback in case the navigate callback is not invoked on native.
    await navigateAfterAuth();
    return true;
  };

  const sendSecondFactorCode = async () => {
    const { error } = await signIn.mfa.sendEmailCode();
    if (error) {
      setFormError(extractErrorMessage(error));
      return false;
    }
    setPendingSecondFactor(true);
    setFormError(null);
    return true;
  };

  const onSignInPress = async () => {
    if (busy) return;
    setFormError(null);

    const nextFieldErrors: typeof fieldErrors = {};
    const emailValidation = validateEmail(emailAddress);
    if (emailValidation) nextFieldErrors.emailAddress = emailValidation;
    if (!password) nextFieldErrors.password = "Password is required.";
    setFieldErrors(nextFieldErrors);
    if (Object.keys(nextFieldErrors).length > 0) return;

    setSubmitting(true);
    try {
      const { error } = await signIn.password({
        emailAddress: normalizeEmail(emailAddress),
        password,
      });

      if (error) {
        setFormError(extractErrorMessage(error));
        return;
      }

      if (signIn.status === "complete") {
        await finalizeSignIn();
        return;
      }

      if (signIn.status === "needs_client_trust") {
        const emailCodeFactor = signIn.supportedSecondFactors?.find(
          (factor) => factor.strategy === "email_code",
        );
        if (emailCodeFactor) {
          await sendSecondFactorCode();
          return;
        }
        setFormError("An extra verification step is required. Please try again or contact support.");
        return;
      }

      if (signIn.status === "needs_second_factor") {
        const emailCodeFactor = signIn.supportedSecondFactors?.find(
          (factor) => factor.strategy === "email_code",
        );
        if (emailCodeFactor) {
          await sendSecondFactorCode();
          return;
        }
        setFormError("Additional verification is required for this account. Please use a supported verification method.");
        return;
      }

      if (signIn.status === "needs_new_password") {
        setFormError("A password reset is required for this account. Please reset your password to continue.");
        return;
      }

      setFormError("We couldn't sign you in right now. Please try again.");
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
      const { error } = await signIn.mfa.verifyEmailCode({ code: code.trim() });
      if (error) {
        setFormError(extractErrorMessage(error));
        return;
      }

      if (signIn.status === "complete") {
        await finalizeSignIn();
        return;
      }

      setFormError("Verification couldn't be completed. Please try again.");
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
      await signIn.reset();
      navigatedRef.current = false;
      setPendingSecondFactor(false);
      setCode("");
      setEmailAddress("");
      setPassword("");
      setFieldErrors({});
      setFormError(null);
    } catch (err) {
      setFormError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (signIn.status === "complete" || isSignedIn) {
    return null;
  }

  const secondFactorStatus =
    signIn.status === "needs_client_trust" || signIn.status === "needs_second_factor";
  const hasEmailCodeFactor = Boolean(
    signIn.supportedSecondFactors?.some((factor) => factor.strategy === "email_code"),
  );
  const showEmailCodeVerification = pendingSecondFactor || (secondFactorStatus && hasEmailCodeFactor);
  const showUnsupportedSecondFactor = secondFactorStatus && !hasEmailCodeFactor && !pendingSecondFactor;

  if (showEmailCodeVerification) {
    return (
      <AuthScreen
        title="Check your email"
        subtitle="Enter the 6-digit code we sent to confirm it's you."
        footer={
          <View className="auth-link-row">
            <Text className="auth-link-copy">Need to use a different account?</Text>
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

          <AuthButton label="Verify and continue" onPress={onVerifyPress} loading={busy} disabled={busy || code.trim().length < 6} />
          <AuthButton label="Send a new code" onPress={sendSecondFactorCode} loading={false} disabled={busy} variant="secondary" />
        </View>
      </AuthScreen>
    );
  }

  if (showUnsupportedSecondFactor) {
    return (
      <AuthScreen
        title="Additional verification needed"
        subtitle="This account requires a verification method that isn’t available in this app right now."
        footer={
          <View className="auth-link-row">
            <Text className="auth-link-copy">Need to use a different account?</Text>
            <Text className="auth-link" onPress={onStartOver} accessibilityRole="button">
              Start over
            </Text>
          </View>
        }
      >
        <View className="auth-form">
          <View className="rounded-2xl border border-destructive/20 bg-destructive/5 px-4 py-3">
            <Text className="text-sm font-sans-medium text-destructive">
              {globalError ||
                "An unsupported verification method is required for this account. Please contact support or use a different sign-in method."}
            </Text>
          </View>
          <AuthButton label="Start over" onPress={onStartOver} loading={busy} disabled={busy} />
        </View>
      </AuthScreen>
    );
  }

  return (
    <AuthScreen
      title="Welcome back"
      subtitle="Sign in to keep track of your subscriptions and stay ahead of renewals."
      footer={
        <View className="auth-link-row">
          <Text className="auth-link-copy">New to Recurrly?</Text>
          <Link href="/(auth)/sign-up" asChild>
            <Text className="auth-link">Create an account</Text>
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
          placeholder="Enter your password"
          value={password}
          onChangeText={(v) => {
            setPassword(v);
            if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: undefined }));
          }}
          secureTextEntry={!showPassword}
          textContentType="password"
          autoComplete="password"
          error={passwordError}
          returnKeyType="done"
          onSubmitEditing={onSignInPress}
        />

        <PressableTextToggle
          shown={showPassword}
          onToggle={() => setShowPassword((s) => !s)}
          label={showPassword ? "Hide password" : "Show password"}
        />

        <AuthButton
          label="Sign in"
          onPress={onSignInPress}
          loading={busy}
          disabled={busy || !emailAddress.trim() || !password}
        />
      </View>
    </AuthScreen>
  );
}


