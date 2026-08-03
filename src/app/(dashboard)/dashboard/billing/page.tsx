'use client';

import { useState } from 'react';
import { AlertTriangle, Check, CreditCard, Download, ExternalLink, Receipt } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { EmptyState } from '@/components/empty-state';
import { StatusBadge } from '@/components/status-badge';
import { DataPagination } from '@/components/data-pagination';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  useBilling,
  useBillingPortal,
  useCancelSubscription,
  useCheckout,
  useInvoices,
  usePlans,
  useResumeSubscription,
} from '@/hooks/use-api';
import { useEntranceSequence } from '@/hooks/use-entrance';
import { cn, formatDate, formatLimit, formatBytes } from '@/lib/utils';
import { useAuth } from '@/providers/auth-provider';

type Interval = 'monthly' | 'yearly';

export default function BillingPage() {
  const { can } = useAuth();
  const [interval, setInterval] = useState<Interval>('monthly');
  const [invoicePage, setInvoicePage] = useState(1);
  const [confirmCancel, setConfirmCancel] = useState(false);

  const { data: billing, isLoading } = useBilling();

  const scope = useEntranceSequence(!isLoading);
  const { data: plans } = usePlans();
  const { data: invoices } = useInvoices({ page: invoicePage, limit: 10, sort: '-createdAt' });

  const checkout = useCheckout();
  const portal = useBillingPortal();
  const cancel = useCancelSubscription();
  const resume = useResumeSubscription();

  const canManage = can('billing:manage');

  if (isLoading) {
    return (
      <>
        <Skeleton className="h-9 w-40" />
        <Skeleton className="h-48 rounded-xl" />
        <Skeleton className="h-96 rounded-xl" />
      </>
    );
  }

  const summary = billing?.summary;
  const currentPlanKey = summary?.planKey;
  const isCanceling = summary?.cancelAtPeriodEnd ?? false;

  return (
    <div ref={scope} className="space-y-6">
      <PageHeader
        data-seq
        eyebrow="Organization"
        title="Billing"
        description="Manage your plan, payment method and invoices."
        actions={
          canManage && billing?.subscription ? (
            <Button variant="outline" onClick={() => portal.mutate()} loading={portal.isPending}>
              <CreditCard />
              Manage payment method
              <ExternalLink className="h-3.5 w-3.5" />
            </Button>
          ) : null
        }
      />

      {/* Current subscription */}
      <Card data-seq>
        <CardHeader className="flex-row items-start justify-between space-y-0">
          <div className="space-y-1">
            <CardTitle className="flex items-center gap-2">
              Current plan
              {summary?.status ? <StatusBadge value={summary.status} /> : null}
            </CardTitle>
            <CardDescription>
              {summary?.planKey ? (
                <>
                  You&apos;re on the <span className="font-medium capitalize text-foreground">{summary.planKey}</span>{' '}
                  plan
                  {summary.interval ? `, billed ${summary.interval}` : ''}.
                </>
              ) : (
                'No paid subscription is active for this workspace.'
              )}
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {isCanceling ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-warning/30 bg-warning/10 p-3">
              <div className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden />
                <p className="text-sm">
                  Your subscription ends on <strong>{formatDate(summary?.currentPeriodEnd)}</strong>. You keep full
                  access until then.
                </p>
              </div>
              {canManage ? (
                <Button size="sm" onClick={() => resume.mutate()} loading={resume.isPending}>
                  Resume subscription
                </Button>
              ) : null}
            </div>
          ) : null}

          <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Renews</dt>
              <dd className="mt-1 text-sm font-medium">
                {formatDate(summary?.currentPeriodEnd)}
                {summary?.daysUntilRenewal != null ? (
                  <span className="ml-1 font-normal text-muted-foreground">({summary.daysUntilRenewal}d)</span>
                ) : null}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Total paid</dt>
              <dd className="mt-1 text-sm font-medium tabular-nums">{billing?.totals.paidFormatted ?? '—'}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Outstanding</dt>
              <dd
                className={cn(
                  'mt-1 text-sm font-medium tabular-nums',
                  (billing?.totals.outstanding ?? 0) > 0 && 'text-warning',
                )}
              >
                {billing?.totals.outstandingFormatted ?? '—'}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Seats included</dt>
              <dd className="mt-1 text-sm font-medium">{formatLimit(billing?.limits.maxUsers ?? -1)}</dd>
            </div>
          </dl>

          {canManage && billing?.subscription && !isCanceling ? (
            <div className="border-t pt-4">
              <Button
                variant="ghost"
                size="sm"
                className="text-destructive hover:text-destructive"
                onClick={() => setConfirmCancel(true)}
              >
                Cancel subscription
              </Button>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {/* Plan picker */}
      <Card data-seq>
        <CardHeader className="flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <CardTitle>Plans</CardTitle>
            <CardDescription>Upgrade or downgrade at any time — changes are prorated.</CardDescription>
          </div>

          <Tabs value={interval} onValueChange={(value) => setInterval(value as Interval)}>
            <TabsList>
              <TabsTrigger value="monthly">Monthly</TabsTrigger>
              <TabsTrigger value="yearly">
                Yearly
                <Badge variant="success" className="ml-1.5 px-1.5 py-0 text-[10px]">
                  −17%
                </Badge>
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </CardHeader>

        <CardContent>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {plans?.map((plan) => {
              const price = plan.prices.find((entry) => entry.interval === interval) ?? plan.prices[0];
              const isCurrent = plan.key === currentPlanKey;

              return (
                <div
                  key={plan.id}
                  className={cn(
                    'relative flex flex-col rounded-xl border p-5 transition-colors',
                    isCurrent ? 'border-primary bg-primary/5' : 'hover:border-foreground/20',
                  )}
                >
                  {isCurrent ? <Badge className="absolute -top-2.5 left-5">Current plan</Badge> : null}

                  <div className="space-y-1">
                    <p className="font-semibold">{plan.name}</p>
                    {plan.description ? <p className="text-xs text-muted-foreground">{plan.description}</p> : null}
                  </div>

                  <div className="mt-4 flex items-baseline gap-1">
                    <span className="text-3xl font-bold tracking-tight">{price?.formatted ?? '—'}</span>
                    <span className="text-sm text-muted-foreground">/{interval === 'yearly' ? 'yr' : 'mo'}</span>
                  </div>

                  <ul className="mt-4 flex-1 space-y-2">
                    {plan.features.slice(0, 6).map((feature) => (
                      <li key={feature} className="flex items-start gap-2 text-sm">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" aria-hidden />
                        <span className="text-muted-foreground">{feature}</span>
                      </li>
                    ))}
                  </ul>

                  <dl className="mt-4 space-y-1 border-t pt-3 text-xs text-muted-foreground">
                    <div className="flex justify-between">
                      <dt>Seats</dt>
                      <dd className="font-medium text-foreground">{formatLimit(plan.limits.maxUsers)}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt>Projects</dt>
                      <dd className="font-medium text-foreground">{formatLimit(plan.limits.maxProjects)}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt>Storage</dt>
                      <dd className="font-medium text-foreground">
                        {formatLimit(plan.limits.maxStorageBytes, formatBytes)}
                      </dd>
                    </div>
                  </dl>

                  <Button
                    className="mt-4 w-full"
                    variant={isCurrent ? 'outline' : 'default'}
                    disabled={isCurrent || !canManage}
                    loading={checkout.isPending && checkout.variables?.planKey === plan.key}
                    onClick={() => checkout.mutate({ planKey: plan.key, interval })}
                  >
                    {isCurrent ? 'Your plan' : 'Choose plan'}
                  </Button>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Invoices */}
      <Card data-seq>
        <CardHeader>
          <CardTitle>Invoices</CardTitle>
          <CardDescription>Your complete billing history.</CardDescription>
        </CardHeader>

        <CardContent className="p-0">
          {invoices?.data.length ? (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Invoice</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="hidden sm:table-cell">Period</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead className="w-12" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {invoices.data.map((invoice) => (
                    <TableRow key={invoice.id}>
                      <TableCell>
                        <p className="font-mono text-sm font-medium">{invoice.number}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatDate(invoice.issuedAt ?? invoice.createdAt)}
                        </p>
                      </TableCell>
                      <TableCell>
                        <StatusBadge value={invoice.status} />
                      </TableCell>
                      <TableCell className="hidden text-sm text-muted-foreground sm:table-cell">
                        {invoice.periodStart
                          ? `${formatDate(invoice.periodStart)} – ${formatDate(invoice.periodEnd)}`
                          : '—'}
                      </TableCell>
                      <TableCell className="text-right font-medium tabular-nums">{invoice.formatted.total}</TableCell>
                      <TableCell>
                        {(invoice.invoicePdfUrl ?? invoice.hostedInvoiceUrl) ? (
                          <Button asChild variant="ghost" size="icon" className="h-8 w-8">
                            <a
                              href={invoice.invoicePdfUrl ?? invoice.hostedInvoiceUrl ?? '#'}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Download invoice ${invoice.number}`}
                            >
                              <Download className="h-4 w-4" />
                            </a>
                          </Button>
                        ) : null}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              <DataPagination meta={invoices.meta} onPageChange={setInvoicePage} />
            </>
          ) : (
            <EmptyState
              icon={Receipt}
              title="No invoices yet"
              description="Invoices appear here once your first payment is processed."
            />
          )}
        </CardContent>
      </Card>

      <ConfirmDialog
        open={confirmCancel}
        onOpenChange={setConfirmCancel}
        title="Cancel subscription"
        description={`Your workspace stays fully active until ${formatDate(summary?.currentPeriodEnd)}. After that it moves to read-only until you resubscribe — your data is never deleted.`}
        confirmLabel="Cancel at period end"
        cancelLabel="Keep subscription"
        destructive
        loading={cancel.isPending}
        onConfirm={async () => {
          await cancel.mutateAsync(false);
          setConfirmCancel(false);
        }}
      />
    </div>
  );
}
