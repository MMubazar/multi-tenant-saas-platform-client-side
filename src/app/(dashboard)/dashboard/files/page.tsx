'use client';

import { useMemo, useRef, useState } from 'react';
import { Download, FileIcon, MoreHorizontal, Search, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/page-header';
import { EmptyState } from '@/components/empty-state';
import { DataPagination } from '@/components/data-pagination';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useDeleteFile, useFiles, useUploadFile } from '@/hooks/use-api';
import { useEntranceSequence, useRowSequence } from '@/hooks/use-entrance';
import { api } from '@/lib/api-client';
import { formatDateTime } from '@/lib/utils';
import { useAuth } from '@/providers/auth-provider';
import type { FileRecord } from '@/types/api';

export default function FilesPage() {
  const { can } = useAuth();
  const inputRef = useRef<HTMLInputElement>(null);

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [pendingDelete, setPendingDelete] = useState<FileRecord | null>(null);

  const params = useMemo(
    () => ({ page, limit: 20, sort: '-createdAt', search: debouncedSearch || undefined }),
    [page, debouncedSearch],
  );

  const { data, isLoading } = useFiles(params);

  const scope = useEntranceSequence(!isLoading);
  const rowScope = useRowSequence(`${page}:${data?.data.length ?? 0}:${data?.data[0]?.id ?? ''}`);
  const uploadFile = useUploadFile();
  const deleteFile = useDeleteFile();

  function onSearchChange(value: string) {
    setSearch(value);
    setPage(1);
    window.clearTimeout((onSearchChange as unknown as { timer?: number }).timer);
    (onSearchChange as unknown as { timer?: number }).timer = window.setTimeout(() => setDebouncedSearch(value), 350);
  }

  async function onFileSelected(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploadProgress(0);
    try {
      await uploadFile.mutateAsync({ file, onProgress: setUploadProgress });
    } finally {
      setUploadProgress(null);
      // Reset so selecting the same file again still fires a change event.
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  /** Downloads resolve to a short-lived signed URL rather than proxying bytes. */
  async function download(file: FileRecord) {
    try {
      const { url } = await api.get<{ url: string }>(`/files/${file.id}/download`);
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch {
      toast.error('Could not generate a download link.');
    }
  }

  return (
    <div ref={scope} className="space-y-6">
      <PageHeader
        data-seq
        eyebrow="Workspace"
        title="Files"
        description="Documents and assets stored in this workspace."
        actions={
          can('file:upload') ? (
            <>
              <input ref={inputRef} type="file" className="hidden" onChange={(event) => void onFileSelected(event)} />
              <Button onClick={() => inputRef.current?.click()} loading={uploadFile.isPending}>
                <Upload />
                Upload file
              </Button>
            </>
          ) : null
        }
      />

      {uploadProgress !== null ? (
        <Card className="p-4">
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="font-medium">Uploading…</span>
              <span className="tabular-nums text-muted-foreground">{uploadProgress}%</span>
            </div>
            <Progress value={uploadProgress} />
          </div>
        </Card>
      ) : null}

      <Card data-seq>
        <div className="border-b p-4">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              value={search}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder="Search files…"
              className="pl-9"
              aria-label="Search files"
            />
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton key={index} className="h-12 w-full" />
            ))}
          </div>
        ) : data?.data.length ? (
          <>
            <div ref={rowScope}>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>File</TableHead>
                    <TableHead className="hidden sm:table-cell">Type</TableHead>
                    <TableHead className="text-right">Size</TableHead>
                    <TableHead className="hidden md:table-cell">Uploaded</TableHead>
                    <TableHead className="w-12" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.data.map((file) => (
                    <TableRow key={file.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-muted">
                            <FileIcon className="h-4 w-4 text-muted-foreground" aria-hidden />
                          </span>
                          <span className="truncate font-medium">{file.originalName}</span>
                        </div>
                      </TableCell>
                      <TableCell className="hidden font-mono text-xs text-muted-foreground sm:table-cell">
                        {file.extension || file.mimeType}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">{file.sizeLabel}</TableCell>
                      <TableCell className="hidden text-sm text-muted-foreground md:table-cell">
                        {formatDateTime(file.createdAt)}
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              aria-label={`Actions for ${file.originalName}`}
                            >
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => void download(file)}>
                              <Download />
                              Download
                            </DropdownMenuItem>
                            {can('file:delete') ? (
                              <>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem destructive onClick={() => setPendingDelete(file)}>
                                  <Trash2 />
                                  Delete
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

            <DataPagination meta={data.meta} onPageChange={setPage} />
          </>
        ) : (
          <EmptyState
            icon={Upload}
            title={debouncedSearch ? 'No files match your search' : 'No files yet'}
            description={debouncedSearch ? 'Try a different term.' : 'Upload your first document to get started.'}
            action={
              can('file:upload') && !debouncedSearch ? (
                <Button onClick={() => inputRef.current?.click()}>
                  <Upload />
                  Upload a file
                </Button>
              ) : null
            }
          />
        )}
      </Card>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
        title="Delete file"
        description={`“${pendingDelete?.originalName}” will be removed and its storage reclaimed.`}
        confirmLabel="Delete file"
        destructive
        loading={deleteFile.isPending}
        onConfirm={async () => {
          if (!pendingDelete) return;
          await deleteFile.mutateAsync(pendingDelete.id);
          setPendingDelete(null);
        }}
      />
    </div>
  );
}
