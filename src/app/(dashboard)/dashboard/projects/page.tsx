'use client';

import { useMemo, useState } from 'react';
import { Download, FolderKanban, MoreHorizontal, Plus, Search, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/page-header';
import { EmptyState } from '@/components/empty-state';
import { StatusBadge } from '@/components/status-badge';
import { DataPagination } from '@/components/data-pagination';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { ProjectFormDialog } from '@/components/dashboard/project-form-dialog';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useDeleteProject, useProjects } from '@/hooks/use-api';
import { useEntranceSequence, useRowSequence } from '@/hooks/use-entrance';
import { api } from '@/lib/api-client';
import { cn, formatDate, toQueryString } from '@/lib/utils';
import { useAuth } from '@/providers/auth-provider';
import type { Project } from '@/types/api';

const STATUSES = ['planning', 'active', 'on_hold', 'completed', 'archived'] as const;
const PRIORITIES = ['low', 'medium', 'high', 'critical'] as const;

export default function ProjectsPage() {
  const { can } = useAuth();

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [priority, setPriority] = useState('all');
  const [sort, setSort] = useState('-createdAt');

  const [editing, setEditing] = useState<Project | null | undefined>(undefined);
  const [pendingDelete, setPendingDelete] = useState<Project | null>(null);

  const params = useMemo(
    () => ({
      page,
      limit,
      sort,
      search: debouncedSearch || undefined,
      status: status === 'all' ? undefined : status,
      priority: priority === 'all' ? undefined : priority,
    }),
    [page, limit, sort, debouncedSearch, status, priority],
  );

  const { data, isLoading, isFetching } = useProjects(params);
  const deleteProject = useDeleteProject();

  const scope = useEntranceSequence(!isLoading);
  const rowScope = useRowSequence(`${page}:${data?.data.length ?? 0}:${data?.data[0]?.id ?? ''}`);

  function onSearchChange(value: string) {
    setSearch(value);
    setPage(1);
    window.clearTimeout((onSearchChange as unknown as { timer?: number }).timer);
    (onSearchChange as unknown as { timer?: number }).timer = window.setTimeout(() => setDebouncedSearch(value), 350);
  }

  async function exportCsv() {
    try {
      await api.download(
        `/projects/export${toQueryString(params)}`,
        `projects-${new Date().toISOString().slice(0, 10)}.csv`,
      );
      toast.success('Export downloaded.');
    } catch {
      toast.error('Export failed. Please try again.');
    }
  }

  return (
    <div ref={scope} className="space-y-6">
      <PageHeader
        data-seq
        eyebrow="Workspace"
        title="Projects"
        description="Everything your team is working on."
        actions={
          <>
            {can('project:export') ? (
              <Button variant="outline" onClick={() => void exportCsv()}>
                <Download />
                Export
              </Button>
            ) : null}
            {can('project:create') ? (
              <Button onClick={() => setEditing(null)}>
                <Plus />
                New project
              </Button>
            ) : null}
          </>
        }
      />

      <Card data-seq>
        <div className="flex flex-col gap-3 border-b p-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              value={search}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder="Search projects…"
              className="pl-9"
              aria-label="Search projects"
            />
          </div>

          <Select
            value={status}
            onValueChange={(value) => {
              setStatus(value);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-full sm:w-[150px]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {STATUSES.map((value) => (
                <SelectItem key={value} value={value} className="capitalize">
                  {value.replace('_', ' ')}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={priority}
            onValueChange={(value) => {
              setPriority(value);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-full sm:w-[150px]">
              <SelectValue placeholder="Priority" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All priorities</SelectItem>
              {PRIORITIES.map((value) => (
                <SelectItem key={value} value={value} className="capitalize">
                  {value}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={sort} onValueChange={setSort}>
            <SelectTrigger className="w-full sm:w-[160px]">
              <SelectValue placeholder="Sort" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="-createdAt">Newest first</SelectItem>
              <SelectItem value="dueDate">Due soonest</SelectItem>
              <SelectItem value="-progress">Most progressed</SelectItem>
              <SelectItem value="name">Name A–Z</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {isLoading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton key={index} className="h-14 w-full" />
            ))}
          </div>
        ) : data?.data.length ? (
          <>
            {/* Dims while a refetch is in flight so stale rows don't read as current. */}
            <div ref={rowScope} className={cn('transition-opacity duration-200', isFetching && 'opacity-50')}>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Project</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="hidden sm:table-cell">Priority</TableHead>
                    <TableHead className="hidden lg:table-cell w-40">Progress</TableHead>
                    <TableHead className="hidden md:table-cell">Due</TableHead>
                    <TableHead className="w-12" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.data.map((project) => (
                    <TableRow key={project.id}>
                      <TableCell>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="rounded border bg-muted px-1.5 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                              {project.key}
                            </span>
                            <p className="truncate font-medium">{project.name}</p>
                          </div>
                          {project.description ? (
                            <p className="mt-0.5 line-clamp-1 text-sm text-muted-foreground">{project.description}</p>
                          ) : null}
                        </div>
                      </TableCell>

                      <TableCell>
                        <StatusBadge value={project.status} />
                      </TableCell>

                      <TableCell className="hidden sm:table-cell">
                        <StatusBadge value={project.priority} kind="priority" />
                      </TableCell>

                      <TableCell className="hidden lg:table-cell">
                        <div className="flex items-center gap-2">
                          <Progress value={project.progress} className="h-1.5" />
                          <span className="w-9 shrink-0 text-right text-xs tabular-nums text-muted-foreground">
                            {project.progress}%
                          </span>
                        </div>
                      </TableCell>

                      <TableCell className="hidden md:table-cell">
                        <span
                          className={
                            project.isOverdue ? 'text-sm font-medium text-destructive' : 'text-sm text-muted-foreground'
                          }
                        >
                          {formatDate(project.dueDate)}
                          {project.isOverdue ? ' · overdue' : ''}
                        </span>
                      </TableCell>

                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              aria-label={`Actions for ${project.name}`}
                            >
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            {can('project:update') ? (
                              <DropdownMenuItem onClick={() => setEditing(project)}>Edit project</DropdownMenuItem>
                            ) : null}
                            {can('project:delete') ? (
                              <>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem destructive onClick={() => setPendingDelete(project)}>
                                  <Trash2 />
                                  Delete project
                                </DropdownMenuItem>
                              </>
                            ) : null}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <DataPagination
              meta={data.meta}
              onPageChange={setPage}
              onLimitChange={(next) => {
                setLimit(next);
                setPage(1);
              }}
            />
          </>
        ) : (
          <EmptyState
            icon={FolderKanban}
            title={debouncedSearch ? 'No projects match your search' : 'No projects yet'}
            description={debouncedSearch ? 'Try a different search term.' : 'Create your first project to get started.'}
            action={
              can('project:create') && !debouncedSearch ? (
                <Button onClick={() => setEditing(null)}>
                  <Plus />
                  Create a project
                </Button>
              ) : null
            }
          />
        )}
      </Card>

      {editing !== undefined ? (
        <ProjectFormDialog
          project={editing}
          open
          onOpenChange={(open) => {
            if (!open) setEditing(undefined);
          }}
        />
      ) : null}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
        title="Delete project"
        description={`“${pendingDelete?.name}” will be removed from your workspace. It is soft-deleted, so an administrator can restore it if this was a mistake.`}
        confirmLabel="Delete project"
        destructive
        loading={deleteProject.isPending}
        onConfirm={async () => {
          if (!pendingDelete) return;
          await deleteProject.mutateAsync(pendingDelete.id);
          setPendingDelete(null);
        }}
      />
    </div>
  );
}
