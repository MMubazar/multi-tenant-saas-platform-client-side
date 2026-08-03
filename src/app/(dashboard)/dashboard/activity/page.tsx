'use client';

import { useMemo, useState } from 'react';
import { Activity, Search } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { EmptyState } from '@/components/empty-state';
import { DataPagination } from '@/components/data-pagination';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useActivity, useAuditLogs } from '@/hooks/use-api';
import { useEntranceSequence, useRowSequence } from '@/hooks/use-entrance';
import { formatDateTime, formatRelative, titleCase } from '@/lib/utils';
import { useAuth } from '@/providers/auth-provider';

type View = 'activity' | 'audit';

/**
 * Two distinct logs behind one page: the activity feed is product UX (what the
 * team did), the audit trail is the compliance record (who changed what, with a
 * before/after diff). Only the latter needs `audit:read`.
 */
export default function ActivityPage() {
  const { can } = useAuth();
  const canReadAudit = can('audit:read');

  const [view, setView] = useState<View>('activity');
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const params = useMemo(
    () => ({ page, limit: 25, sort: '-createdAt', search: debouncedSearch || undefined }),
    [page, debouncedSearch],
  );

  const activity = useActivity(view === 'activity' ? params : { ...params, limit: 0 });
  const audit = useAuditLogs(view === 'audit' && canReadAudit ? params : { ...params, limit: 0 });

  function onSearchChange(value: string) {
    setSearch(value);
    setPage(1);
    window.clearTimeout((onSearchChange as unknown as { timer?: number }).timer);
    (onSearchChange as unknown as { timer?: number }).timer = window.setTimeout(() => setDebouncedSearch(value), 350);
  }

  const isLoading = view === 'activity' ? activity.isLoading : audit.isLoading;

  const scope = useEntranceSequence(!isLoading);
  const rowScope = useRowSequence(`${view}:${page}`, 'tbody > tr, ul > li');

  return (
    <div ref={scope} className="space-y-6">
      <PageHeader
        data-seq
        eyebrow="Organization"
        title="Activity"
        description="A record of everything that happens in this workspace."
        actions={
          canReadAudit ? (
            <Tabs
              value={view}
              onValueChange={(value) => {
                setView(value as View);
                setPage(1);
              }}
            >
              <TabsList>
                <TabsTrigger value="activity">Activity feed</TabsTrigger>
                <TabsTrigger value="audit">Audit trail</TabsTrigger>
              </TabsList>
            </Tabs>
          ) : null
        }
      />

      <Card data-seq ref={rowScope}>
        <div className="border-b p-4">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              value={search}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder={view === 'audit' ? 'Search by action, resource or actor…' : 'Search activity…'}
              className="pl-9"
              aria-label="Search"
            />
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 8 }).map((_, index) => (
              <Skeleton key={index} className="h-12 w-full" />
            ))}
          </div>
        ) : view === 'activity' ? (
          activity.data?.data.length ? (
            <>
              <ul className="divide-y">
                {activity.data.data.map((entry) => (
                  <li
                    key={entry.id}
                    className="group flex items-start gap-3 px-4 py-3 transition-colors hover:bg-muted/40"
                  >
                    <span
                      className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-primary transition-transform duration-200 ease-snap group-hover:scale-150"
                      aria-hidden
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px]">{entry.description}</p>
                      <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[10.5px] uppercase tracking-wider text-muted-foreground">
                        <span>{entry.actorName}</span>
                        <span aria-hidden>·</span>
                        <span>{formatRelative(entry.createdAt)}</span>
                        <span className="rounded border bg-muted/60 px-1.5 py-0.5 normal-case tracking-normal">
                          {entry.action}
                        </span>
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
              <DataPagination meta={activity.data.meta} onPageChange={setPage} />
            </>
          ) : (
            <EmptyState
              icon={Activity}
              title="No activity recorded"
              description="Actions taken in this workspace will appear here."
            />
          )
        ) : audit.data?.data.length ? (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>When</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead className="hidden md:table-cell">Actor</TableHead>
                  <TableHead>Result</TableHead>
                  <TableHead className="hidden lg:table-cell">Source IP</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {audit.data.data.map((entry) => (
                  <TableRow key={entry.id}>
                    <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                      {formatDateTime(entry.createdAt)}
                    </TableCell>
                    <TableCell>
                      <p className="font-mono text-xs font-medium">{entry.action}</p>
                      <p className="text-xs text-muted-foreground">{titleCase(entry.resource)}</p>
                    </TableCell>
                    <TableCell className="hidden text-sm md:table-cell">{entry.actorEmail ?? 'System'}</TableCell>
                    <TableCell>
                      <Badge variant={entry.status === 'success' ? 'success' : 'destructive'}>{entry.status}</Badge>
                    </TableCell>
                    <TableCell className="hidden font-mono text-xs text-muted-foreground lg:table-cell">
                      {entry.ip ?? '—'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <DataPagination meta={audit.data.meta} onPageChange={setPage} />
          </>
        ) : (
          <EmptyState
            icon={Activity}
            title="No audit entries"
            description="Security-relevant events will be recorded here."
          />
        )}
      </Card>
    </div>
  );
}
