'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/components/GoogleAuth';
import { useToast } from '@/hooks/use-toast';
import { FREE_LIMITS } from '@/lib/types';

function PricingContent() {
  const { user } = useAuth();
  const { toast } = useToast();
  const searchParams = useSearchParams();
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const checkoutResult = searchParams.get('checkout');
    if (checkoutResult === 'cancelled') {
      toast({
        title: 'Checkout cancelled',
        description: 'Your checkout was cancelled. You can try again anytime.',
      });
    }
  }, [searchParams, toast]);

  const handleUpgrade = async () => {
    if (!user) {
      toast({
        title: 'Sign in required',
        description: 'Please sign in with Google to upgrade to Pro.',
      });
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch('/api/stripe/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          userEmail: user.email,
        }),
      });

      const data = await response.json();

      if (data.error) {
        if (response.status === 503) {
          toast({
            title: 'Coming soon',
            description: 'Pro subscriptions are not yet available. Stay tuned!',
          });
        } else {
          toast({
            title: 'Error',
            description: data.error,
            variant: 'destructive',
          });
        }
        return;
      }

      if (data.url) {
        window.location.href = data.url;
      }
    } catch (error) {
      console.error('Checkout error:', error);
      toast({
        title: 'Error',
        description: 'Failed to start checkout. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const stripeConfigured = false;

  return (
    <div className="max-w-4xl mx-auto">
      <div className="text-center mb-12">
        <h1 className="text-3xl font-bold mb-4">Simple, Transparent Pricing</h1>
        <p className="text-xl text-muted-foreground">
          Start free. Upgrade when you need more.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-8">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              Free
              <Badge variant="secondary">Current</Badge>
            </CardTitle>
            <CardDescription>Perfect for trying out Flow Journal</CardDescription>
            <div className="pt-4">
              <span className="text-4xl font-bold">$0</span>
              <span className="text-muted-foreground">/month</span>
            </div>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              <li className="flex items-center gap-2">
                <CheckIcon />
                <span>{FREE_LIMITS.maxClients} client</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckIcon />
                <span>{FREE_LIMITS.historyDays}-day history</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckIcon />
                <span>{FREE_LIMITS.exportsPerMonth} exports/month</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckIcon />
                <span>1 free export (no signup)</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckIcon />
                <span>Weekly pack generation</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckIcon />
                <span>Local data storage</span>
              </li>
            </ul>
          </CardContent>
          <CardFooter>
            <Link href="/app" className="w-full">
              <Button variant="outline" className="w-full">Get Started Free</Button>
            </Link>
          </CardFooter>
        </Card>

        <Card className="border-primary">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              Pro
              <Badge>Recommended</Badge>
            </CardTitle>
            <CardDescription>For active freelancers with multiple clients</CardDescription>
            <div className="pt-4">
              <span className="text-4xl font-bold">$9</span>
              <span className="text-muted-foreground">/month</span>
            </div>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              <li className="flex items-center gap-2">
                <CheckIcon />
                <span>Unlimited clients</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckIcon />
                <span>90-day history</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckIcon />
                <span>Unlimited exports</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckIcon />
                <span>AI-powered summaries</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckIcon />
                <span>Cloud sync across devices</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckIcon />
                <span>Priority support</span>
              </li>
            </ul>
          </CardContent>
          <CardFooter>
            {stripeConfigured ? (
              <Button onClick={handleUpgrade} className="w-full" disabled={isLoading}>
                {isLoading ? 'Loading...' : 'Upgrade to Pro'}
              </Button>
            ) : (
              <Button className="w-full" disabled>Coming Soon</Button>
            )}
          </CardFooter>
        </Card>
      </div>

      <div className="mt-16">
        <h2 className="text-2xl font-bold text-center mb-8">Frequently Asked Questions</h2>
        <div className="grid md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Can I use Flow Journal without signing up?</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Yes! You can start using Flow Journal immediately without creating an account.
                Your data is stored locally in your browser. Sign in with Google to sync across devices.
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">What happens when I hit the free export limit?</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                You get 1 free golden export without any signup, plus 3 exports per month on the free plan.
                Upgrade to Pro for unlimited exports.
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Can I cancel anytime?</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Absolutely! You can cancel your Pro subscription at any time. You will keep Pro access
                until the end of your billing period.
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Is my data secure?</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Your data is stored securely. In free mode, data stays in your browser.
                With a Pro account, data is encrypted and synced to secure cloud storage.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function CheckIcon() {
  return (
    <svg className="w-5 h-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
    </svg>
  );
}

export default function PricingPage() {
  return (
    <Suspense fallback={<div className="flex justify-center py-12">Loading...</div>}>
      <PricingContent />
    </Suspense>
  );
}
