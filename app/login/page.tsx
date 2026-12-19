"use client";

import { Suspense, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { signIn } from "next-auth/react";
import { PasswordInput } from "@/components/PasswordInput";
import { safeInternalPath, withCallbackUrl } from "@/lib/safeInternalPath";
import { EMAIL_MESSAGE, EmailSchema } from "@/lib/validation/schemas";

const UNAVAILABLE_MESSAGE =
    "We couldn't sign you in right now. Please try again in a moment.";

export default function LoginPage() {
    return (
        <Suspense fallback={null}>
            <LoginForm />
        </Suspense>
    );
}

function LoginForm() {
    const router = useRouter();
    // Where to go after login (e.g. back to an invite link). Only used if it
    // points inside this app; otherwise we go to the dashboard.
    const callbackUrl = safeInternalPath(
        useSearchParams().get("callbackUrl")
    );
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    async function handleSubmit(e: FormEvent) {
        e.preventDefault();//necessary to write with e:form event to prevent full page loader
        setError(null);

        const parsedEmail = EmailSchema.safeParse(email);
        if (!parsedEmail.success) {
            setError(EMAIL_MESSAGE);
            return;
        }

        setIsSubmitting(true);

        try {
            const result = await signIn("credentials", {
                email: parsedEmail.data,
                password,
                redirect: false,
            });

            if (!result) {
                setError(UNAVAILABLE_MESSAGE);
                return;
            }

            if (result.error) {
                // Wrong credentials stay generic: never reveal whether the
                // email exists. Anything else is treated as a server problem,
                // never blamed on the user's password.
                setError(
                    result.error === "CredentialsSignin"
                        ? "Incorrect email or password."
                        : UNAVAILABLE_MESSAGE
                );
                return;
            }

            router.push(callbackUrl ?? "/dashboard");
        } catch {
            setError(UNAVAILABLE_MESSAGE);
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <div className="flex flex-1 items-center justify-center bg-zinc-50 px-4 dark:bg-black">
            <div className="animate-fade-in-up w-full max-w-sm rounded-xl border border-black/[.08] bg-white p-8 dark:border-white/[.145] dark:bg-zinc-950">
                <h1 className="text-2xl font-semibold text-zinc-950 dark:text-zinc-50">
                    Log in
                </h1>
                <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                    Welcome back to DocMind.
                </p>

                <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
                    <div className="flex flex-col gap-1.5">
                        <label
                            htmlFor="email"
                            className="text-sm font-medium text-zinc-800 dark:text-zinc-200"
                        >
                            Email
                        </label>
                        <input
                            id="email"
                            type="email"
                            required
                            autoComplete="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="rounded-md border border-black/[.12] bg-transparent px-3 py-2 text-sm text-zinc-950 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/30 dark:border-white/[.15] dark:text-zinc-50 dark:focus:border-indigo-400"
                        />
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <label
                            htmlFor="password"
                            className="text-sm font-medium text-zinc-800 dark:text-zinc-200"
                        >
                            Password
                        </label>
                        <PasswordInput
                            id="password"
                            required
                            autoComplete="current-password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                        />
                    </div>

                    {error && (
                        <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
                    )}

                    <button
                        type="submit"
                        disabled={isSubmitting}
                        className="mt-2 flex h-10 items-center justify-center gap-1.5 rounded-full bg-indigo-600 text-sm font-medium text-white transition-all duration-150 hover:bg-indigo-700 hover:shadow-sm active:scale-[0.98] disabled:opacity-60 dark:bg-indigo-500 dark:hover:bg-indigo-400"
                    >
                        {isSubmitting && <Loader2 size={14} className="animate-spin" />}
                        {isSubmitting ? "Logging in..." : "Log in"}
                    </button>
                </form>

                <p className="mt-6 text-center text-sm text-zinc-600 dark:text-zinc-400">
                    Don&apos;t have an account?{" "}
                    <Link
                        href={withCallbackUrl("/signup", callbackUrl)}
                        className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                    >
                        Sign up
                    </Link>
                </p>
            </div>
        </div>
    );
}
