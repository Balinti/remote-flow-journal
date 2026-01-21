'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function LandingPage() {
  return (
    <div className="flex flex-col items-center">
      {/* Hero Section */}
      <section className="text-center py-16 max-w-3xl">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl mb-4">
          Turn Your Work Into
          <span className="text-primary block">Client-Ready Timesheets</span>
        </h1>
        <p className="text-xl text-muted-foreground mb-8">
          A freelancer proof-of-work payment journal that transforms your calendar activity
          into timesheets, weekly status updates, and invoice narratives—no manual journaling required.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link href="/app">
            <Button size="lg" className="w-full sm:w-auto text-lg px-8 py-6">
              Try it now
            </Button>
          </Link>
          <Link href="/pricing">
            <Button variant="outline" size="lg" className="w-full sm:w-auto text-lg px-8 py-6">
              View Pricing
            </Button>
          </Link>
        </div>
        <p className="text-sm text-muted-foreground mt-4">
          No signup required. Start tracking instantly.
        </p>
      </section>

      {/* Features Section */}
      <section className="py-12 w-full max-w-5xl">
        <h2 className="text-2xl font-bold text-center mb-8">How It Works</h2>
        <div className="grid md:grid-cols-3 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <span className="bg-primary text-primary-foreground w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold">1</span>
                Track Your Work
              </CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Add work items manually, import sample data, or paste calendar events.
                Track time, descriptions, and billable status for each task.
              </CardDescription>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <span className="bg-primary text-primary-foreground w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold">2</span>
                Review & Confirm
              </CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Review your daily work items, edit details, toggle billable status,
                and confirm entries before generating reports.
              </CardDescription>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <span className="bg-primary text-primary-foreground w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold">3</span>
                Generate & Export
              </CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Generate weekly packs with timesheets, status updates, and invoice narratives.
                Export as CSV or copy email-ready templates.
              </CardDescription>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="py-12 w-full max-w-4xl">
        <h2 className="text-2xl font-bold text-center mb-8">Why Freelancers Love Flow Journal</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="flex items-start gap-3 p-4">
            <svg className="w-6 h-6 text-green-500 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
            <div>
              <h3 className="font-semibold">No More Time Tracking Anxiety</h3>
              <p className="text-sm text-muted-foreground">Stop forgetting to log hours. Import and review at the end of each day.</p>
            </div>
          </div>
          <div className="flex items-start gap-3 p-4">
            <svg className="w-6 h-6 text-green-500 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
            <div>
              <h3 className="font-semibold">Professional Status Updates</h3>
              <p className="text-sm text-muted-foreground">AI-generated weekly summaries that highlight your achievements.</p>
            </div>
          </div>
          <div className="flex items-start gap-3 p-4">
            <svg className="w-6 h-6 text-green-500 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
            <div>
              <h3 className="font-semibold">Invoice-Ready Narratives</h3>
              <p className="text-sm text-muted-foreground">Generate compelling invoice descriptions that justify your billing.</p>
            </div>
          </div>
          <div className="flex items-start gap-3 p-4">
            <svg className="w-6 h-6 text-green-500 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
            <div>
              <h3 className="font-semibold">Works Offline First</h3>
              <p className="text-sm text-muted-foreground">Start immediately. Sign in later to sync across devices.</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 text-center">
        <Card className="p-8 max-w-lg mx-auto">
          <CardHeader>
            <CardTitle>Ready to streamline your freelance workflow?</CardTitle>
            <CardDescription>
              Start using Flow Journal now—no signup required.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/app">
              <Button size="lg" className="w-full">
                Try it now
              </Button>
            </Link>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
