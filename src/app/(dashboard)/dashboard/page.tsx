'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Activity, ArrowUpRight, FolderKanban, HardDrive, TrendingUp, Users } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { StatCard } from '@/components/dashboard/stat-card';
import { EmptyState } from '@/components/empty-state';
import { Reveal } from '@/components/motion/reveal';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { useDashboard } from '@/hooks/use-api';
import { useEntranceSequence } from '@/hooks/use-entrance';
import { formatBytes, formatCurrency, formatNumber, formatRelative, titleCase } from '@/lib/utils';

type Range = '7d' | '30d' | '12m';

/** Chart series colours resolve from the theme so dark mode is handled once. */
const SERIES = [
  'hsl(var(--chart-1))',
  'hsl(var(--chart-2))',
  'hsl(var(--chart-3))',
  'hsl(var(--chart-4))',
  'hsl(var(--chart-5))',
];

const AXIS_PROPS = {
  stroke: 'hsl(var(--muted-foreground))',
  fontSize: 11,
  tickLine: false,
  axisLine: false,
} as const;

const TOOLTIP_STYLE = {
  backgroundColor: 'hsl(var(--popover))',
  border: '1px solid hsl(var(--border))',
  borderRadius: 10,
  fontSize: 12,
  boxShadow: '0 10px 30px -14px hsl(var(--shadow) / 0.3)',
  color: 'hsl(var(--popover-foreground))',
} as const;

export default function DashboardPage() {
  const [range, setRange] = useState<Range>('12m');
  const { data, isLoading } = useDashboard(range);

  // The entrance sequence waits for real content, so it never plays against a
  // skeleton and then again against the data.
  const scope = useEntranceSequence(!isLoading && Boolean(data));

  if (isLoading) return <DashboardSkeleton />;

  if (!data) {
    return (
      <EmptyState
        icon={Activity}
        title="No data available"
        description="We couldn't load your dashboard. Try refreshing the page."
      />
    );
  }

  const growthData = data.users.growth.map((point) => ({ ...point, label: point.period }));
  const revenueData = data.revenue.byMonth.map((point) => ({ ...point, label: point.period }));
  const statusData = data.projects.byStatus.map((entry) => ({ name: titleCase(entry.status), value: entry.count }));

  // Collected against everything invoiced, so the gauge reads as "how much of
  // what we billed has actually landed".
  const billedTotal = data.revenue.paid + data.revenue.outstanding;

  return (
    <div ref={scope} className="space-y-6">
      <div data-seq>
        <PageHeader
          eyebrow="Workspace"
          title="Overview"
          description="How your workspace is tracking right now."
          actions={
            <Tabs value={range} onValueChange={(value) => setRange(value as Range)}>
              <TabsList>
                <TabsTrigger value="7d">7 days</TabsTrigger>
                <TabsTrigger value="30d">30 days</TabsTrigger>
                <TabsTrigger value="12m">12 months</TabsTrigger>
              </TabsList>
            </Tabs>
          }
        />
      </div>

      <div data-seq className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Team members"
          value={data.users.total}
          icon={Users}
          hint={`${formatNumber(data.users.active)} active · ${formatNumber(data.users.pending)} pending`}
          progress={data.seats.percentUsed}
          progressLabel={
            data.seats.percentUsed === null ? 'Unlimited seats' : `${data.seats.used} of ${data.seats.limit} seats used`
          }
          delaySeconds={0.1}
        />
        <StatCard
          label="Projects"
          value={data.projects.total}
          icon={FolderKanban}
          hint={data.projects.overdue ? `${formatNumber(data.projects.overdue)} overdue` : 'Nothing overdue'}
          progress={data.projects.completionRate}
          progressLabel={`${formatNumber(data.projects.completed)} of ${formatNumber(data.projects.total)} complete`}
          gaugeTone="success"
          tone={data.projects.overdue > 0 ? 'warning' : 'default'}
          delaySeconds={0.16}
        />
        <StatCard
          label="Storage used"
          value={data.storage.usedBytes}
          format={(value) => formatBytes(value)}
          icon={HardDrive}
          hint={data.storage.percentUsed === null ? 'Unlimited' : `${data.storage.percentUsed}% of your plan`}
          progress={data.storage.percentUsed}
          delaySeconds={0.22}
        />
        <StatCard
          label="Revenue collected"
          value={data.revenue.paid}
          format={(value) => formatCurrency(value)}
          icon={TrendingUp}
          hint={
            data.revenue.outstanding > 0
              ? `${formatCurrency(data.revenue.outstanding)} outstanding`
              : `${data.revenue.invoiceCount} invoice${data.revenue.invoiceCount === 1 ? '' : 's'}`
          }
          progress={billedTotal > 0 ? Math.round((data.revenue.paid / billedTotal) * 100) : null}
          progressLabel={
            billedTotal > 0
              ? `${formatCurrency(data.revenue.paid)} of ${formatCurrency(billedTotal)} billed`
              : undefined
          }
          gaugeTone="success"
          tone={data.revenue.outstanding > 0 ? 'warning' : 'success'}
          delaySeconds={0.28}
        />
      </div>

      <div data-seq className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Team growth</CardTitle>
            <CardDescription>New members added over time</CardDescription>
          </CardHeader>
          <CardContent className="pl-0">
            {growthData.length ? (
              <ResponsiveContainer width="100%" height={260}>
                <AreaChart data={growthData} margin={{ top: 4, right: 16, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="growthFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={SERIES[0]} stopOpacity={0.28} />
                      <stop offset="100%" stopColor={SERIES[0]} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="2 4" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis dataKey="label" {...AXIS_PROPS} />
                  <YAxis allowDecimals={false} width={40} {...AXIS_PROPS} />
                  <Tooltip
                    contentStyle={TOOLTIP_STYLE}
                    cursor={{ stroke: 'hsl(var(--primary))', strokeDasharray: '3 3' }}
                  />
                  <Area
                    type="monotone"
                    dataKey="count"
                    name="New members"
                    stroke={SERIES[0]}
                    strokeWidth={2}
                    fill="url(#growthFill)"
                    animationDuration={900}
                    animationEasing="ease-out"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState title="No growth data yet" description="Invite your first team members to see this chart." />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Projects by status</CardTitle>
            <CardDescription>Current distribution</CardDescription>
          </CardHeader>
          <CardContent>
            {statusData.length ? (
              <>
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie
                      data={statusData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={55}
                      outerRadius={85}
                      paddingAngle={2}
                      strokeWidth={0}
                      animationDuration={900}
                    >
                      {statusData.map((entry, index) => (
                        <Cell key={entry.name} fill={SERIES[index % SERIES.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                  </PieChart>
                </ResponsiveContainer>

                <ul className="mt-3 space-y-2">
                  {statusData.map((entry, index) => (
                    <li key={entry.name} className="flex items-center justify-between text-[13px]">
                      <span className="flex items-center gap-2">
                        <span
                          className="h-2 w-2 rounded-[1px]"
                          style={{ backgroundColor: SERIES[index % SERIES.length] }}
                          aria-hidden
                        />
                        {entry.name}
                      </span>
                      <span className="metric text-[13px]">{formatNumber(entry.value)}</span>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <EmptyState title="No projects yet" />
            )}
          </CardContent>
        </Card>
      </div>

      <Reveal className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Revenue</CardTitle>
            <CardDescription>Paid invoices by month</CardDescription>
          </CardHeader>
          <CardContent className="pl-0">
            {revenueData.length ? (
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={revenueData} margin={{ top: 4, right: 16, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="2 4" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis dataKey="label" {...AXIS_PROPS} />
                  <YAxis width={56} tickFormatter={(value: number) => formatCurrency(value)} {...AXIS_PROPS} />
                  <Tooltip
                    contentStyle={TOOLTIP_STYLE}
                    cursor={{ fill: 'hsl(var(--primary) / 0.06)' }}
                    formatter={(value: number) => [formatCurrency(value), 'Revenue']}
                  />
                  <Bar
                    dataKey="revenue"
                    fill={SERIES[1]}
                    radius={[4, 4, 0, 0]}
                    maxBarSize={44}
                    animationDuration={900}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState title="No revenue recorded" description="Paid invoices will appear here." />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <div className="space-y-1">
              <CardTitle>Recent activity</CardTitle>
              <CardDescription>Latest changes in this workspace</CardDescription>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link href="/dashboard/activity">
                All
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {data.activity.length ? (
              /* A hairline timeline: the rule is the thread, each dot an event. */
              <ul className="relative space-y-3.5 pl-4 before:absolute before:left-[3px] before:top-1.5 before:h-[calc(100%-12px)] before:w-px before:bg-gradient-to-b before:from-border before:via-border before:to-transparent">
                {data.activity.slice(0, 7).map((entry) => (
                  <li key={entry.id} className="relative">
                    <span
                      className="absolute -left-4 top-1.5 h-[7px] w-[7px] rounded-full border-2 border-card bg-primary"
                      aria-hidden
                    />
                    <p className="truncate text-[13px]">{entry.description}</p>
                    <p className="mt-0.5 font-mono text-[10.5px] uppercase tracking-wider text-muted-foreground">
                      {entry.actorName} · {formatRelative(entry.createdAt)}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                title="Nothing has happened yet"
                description="Activity will show up here as your team works."
              />
            )}
          </CardContent>
        </Card>
      </Reveal>

      {data.storage.byType.length ? (
        <Reveal>
          <Card>
            <CardHeader>
              <CardTitle>Storage breakdown</CardTitle>
              <CardDescription>What&apos;s taking up space</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {data.storage.byType.map((entry) => {
                const share = data.storage.usedBytes > 0 ? Math.round((entry.bytes / data.storage.usedBytes) * 100) : 0;
                return (
                  <div key={entry.type} className="space-y-2">
                    <div className="flex items-center justify-between text-[13px]">
                      <span className="font-medium capitalize">{entry.type}</span>
                      <span className="font-mono text-xs text-muted-foreground">
                        {formatBytes(entry.bytes)} · {entry.count} file{entry.count === 1 ? '' : 's'} · {share}%
                      </span>
                    </div>
                    <Progress value={share} className="h-1.5" />
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </Reveal>
      ) : null}
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between border-b pb-5">
        <div className="space-y-2">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-7 w-40" />
          <Skeleton className="h-4 w-64" />
        </div>
        <Skeleton className="h-9 w-64" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-[148px] rounded-xl" />
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Skeleton className="h-80 rounded-xl lg:col-span-2" />
        <Skeleton className="h-80 rounded-xl" />
      </div>
    </div>
  );
}
