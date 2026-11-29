import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, CheckCircle2, LoaderCircle, Mail } from "lucide-react";
import { useForm } from "react-hook-form";
import { Link } from "react-router";
import { motion } from "framer-motion";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  forgotPasswordSchema,
  type ForgotPasswordSchema,
} from "@/types/validations/auth/auth";
import { useForgotPasswordMutation } from "@/redux/features/auth/auth.api";
import type { ApiError } from "@/types/shared";

export function ForgotPasswordCard() {
  const [forgotPassword, { isLoading }] = useForgotPasswordMutation();
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);

  const form = useForm<ForgotPasswordSchema>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: {
      email: "",
    },
  });

  const isSubmitting = form.formState.isSubmitting || isLoading;

  async function onSubmit(values: ForgotPasswordSchema) {
    try {
      const response = await forgotPassword({ email: values.email }).unwrap();
      toast.success(response?.message || "Password reset instructions sent to your email");
      setSubmittedEmail(values.email);
    } catch (err) {
      const error = err as ApiError;
      toast.error(
        error?.data?.message || "Failed to process request. Please try again."
      );
    }
  }

  const handleResend = async () => {
    if (!submittedEmail) return;
    try {
      const response = await forgotPassword({ email: submittedEmail }).unwrap();
      toast.success(response?.message || "Reset link resent successfully");
    } catch (err) {
      const error = err as ApiError;
      toast.error(
        error?.data?.message || "Failed to resend reset link. Please try again."
      );
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="w-full max-w-100 sm:min-w-100 md:min-w-112.5"
    >
      <Card className="rounded-2xl border-0 bg-card shadow-sm">
        <CardContent className="p-7 sm:p-8">
          <div className="mb-7 flex flex-col items-center text-center">
            <div className="mb-4 grid size-18 shrink-0 place-items-center rounded-xl border border-border/60 bg-background shadow-xs">
              <img
                src="/commerce-os.png"
                alt="CommerceOS"
                className="size-14 rounded-xl object-contain"
              />
            </div>
            <h1 className="text-xl font-semibold tracking-tight text-foreground">
              {submittedEmail ? "Check your email" : "Forgot Password?"}
            </h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              {submittedEmail
                ? `We've sent password reset instructions to ${submittedEmail}`
                : "No worries! Enter your email address and we'll send you a password reset link."}
            </p>
          </div>

          {submittedEmail ? (
            <div className="space-y-4">
              <div className="flex items-start gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-xs text-emerald-800 dark:text-emerald-200">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <div className="space-y-1">
                  <p className="font-medium text-emerald-900 dark:text-emerald-100">
                    Reset link dispatched
                  </p>
                  <p className="text-emerald-700/90 dark:text-emerald-300/90">
                    If an account exists with this email, you will receive instructions within a few minutes. Check your spam folder if it doesn't appear.
                  </p>
                </div>
              </div>

              <div className="space-y-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleResend}
                  disabled={isLoading}
                  className="h-11 w-full rounded-xl text-sm font-medium"
                >
                  {isLoading && (
                    <LoaderCircle className="mr-2 size-4 animate-spin" />
                  )}
                  Resend reset link
                </Button>

                <Button
                  asChild
                  variant="ghost"
                  className="h-11 w-full rounded-xl text-sm font-medium text-muted-foreground hover:text-foreground"
                >
                  <Link to="/auth/login" className="flex items-center justify-center gap-2">
                    <ArrowLeft className="size-4" />
                    Back to sign in
                  </Link>
                </Button>
              </div>
            </div>
          ) : (
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs font-medium text-muted-foreground">
                        Email Address
                      </FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Mail className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                          <Input
                            type="email"
                            placeholder="name@example.com"
                            autoComplete="email"
                            className="h-11 rounded-xl bg-muted/40 pl-9 shadow-none transition-colors focus-visible:bg-background"
                            {...field}
                          />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Button
                  type="submit"
                  className="h-11 w-full rounded-xl text-sm font-semibold shadow-sm transition-colors hover:bg-primary/90"
                  disabled={isSubmitting}
                >
                  {isSubmitting && (
                    <LoaderCircle className="mr-2 size-4 animate-spin" />
                  )}
                  Send reset link
                </Button>

                <div className="pt-2 text-center">
                  <Link
                    to="/auth/login"
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
                  >
                    <ArrowLeft className="size-3.5" />
                    Back to sign in
                  </Link>
                </div>
              </form>
            </Form>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
