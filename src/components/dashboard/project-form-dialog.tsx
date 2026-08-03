'use client';

import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FormError } from '@/components/form-error';
import { useSaveProject } from '@/hooks/use-api';
import { ApiClientError } from '@/lib/api-client';
import type { Project } from '@/types/api';

const schema = z.object({
  name: z.string().min(2, 'Project name is required').max(160),
  key: z
    .string()
    .max(12)
    .regex(/^[A-Za-z0-9]*$/, 'Letters and digits only')
    .optional(),
  description: z.string().max(2000).optional(),
  status: z.enum(['planning', 'active', 'on_hold', 'completed', 'archived']),
  priority: z.enum(['low', 'medium', 'high', 'critical']),
  progress: z.coerce.number().int().min(0).max(100),
  budget: z.string().optional(),
  startDate: z.string().optional(),
  dueDate: z.string().optional(),
  tags: z.string().optional(),
});

type Values = z.infer<typeof schema>;

interface ProjectFormDialogProps {
  project: Project | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Dates arrive as ISO strings; `<input type="date">` needs a bare `YYYY-MM-DD`. */
function toDateInput(value: string | null | undefined): string {
  return value ? value.slice(0, 10) : '';
}

export function ProjectFormDialog({ project, open, onOpenChange }: ProjectFormDialogProps) {
  const isEdit = Boolean(project);
  const saveProject = useSaveProject();

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: '',
      key: '',
      description: '',
      status: 'planning',
      priority: 'medium',
      progress: 0,
      budget: '',
      startDate: '',
      dueDate: '',
      tags: '',
    },
  });

  useEffect(() => {
    form.reset({
      name: project?.name ?? '',
      key: project?.key ?? '',
      description: project?.description ?? '',
      status: project?.status ?? 'planning',
      priority: project?.priority ?? 'medium',
      progress: project?.progress ?? 0,
      budget: project?.budget != null ? String(project.budget) : '',
      startDate: toDateInput(project?.startDate),
      dueDate: toDateInput(project?.dueDate),
      tags: project?.tags.join(', ') ?? '',
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project]);

  async function onSubmit(values: Values) {
    try {
      await saveProject.mutateAsync({
        id: project?.id,
        name: values.name,
        // The server derives a key from the name when one is not supplied.
        key: values.key ? values.key.toUpperCase() : undefined,
        description: values.description || undefined,
        status: values.status,
        priority: values.priority,
        progress: values.progress,
        budget: values.budget ? Number(values.budget) : null,
        startDate: values.startDate || undefined,
        dueDate: values.dueDate || undefined,
        tags: values.tags
          ? values.tags
              .split(',')
              .map((tag) => tag.trim())
              .filter(Boolean)
          : [],
      });

      onOpenChange(false);
    } catch (error) {
      if (error instanceof ApiClientError) {
        for (const [field, message] of Object.entries(error.fieldErrorMap)) {
          form.setError(field as keyof Values, { message });
        }
        if (!error.fieldErrors.length) form.setError('root', { message: error.message });
      }
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit project' : 'New project'}</DialogTitle>
          <DialogDescription>
            {isEdit ? 'Update the details of this project.' : 'Give your project a name — everything else is optional.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <FormError message={form.formState.errors.root?.message} variant="banner" />

          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2 space-y-2">
              <Label htmlFor="name" required>
                Name
              </Label>
              <Input id="name" autoFocus error={Boolean(form.formState.errors.name)} {...form.register('name')} />
              <FormError message={form.formState.errors.name?.message} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="key">Key</Label>
              <Input
                id="key"
                placeholder="Auto"
                className="font-mono uppercase"
                maxLength={12}
                {...form.register('key')}
              />
              <FormError message={form.formState.errors.key?.message} />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              rows={3}
              placeholder="What is this project about?"
              {...form.register('description')}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="status">Status</Label>
              <Select
                value={form.watch('status')}
                onValueChange={(value) => form.setValue('status', value as Values['status'])}
              >
                <SelectTrigger id="status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="planning">Planning</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="on_hold">On hold</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="archived">Archived</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="priority">Priority</Label>
              <Select
                value={form.watch('priority')}
                onValueChange={(value) => form.setValue('priority', value as Values['priority'])}
              >
                <SelectTrigger id="priority">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="critical">Critical</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="startDate">Start date</Label>
              <Input id="startDate" type="date" {...form.register('startDate')} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="dueDate">Due date</Label>
              <Input id="dueDate" type="date" {...form.register('dueDate')} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="progress">Progress ({form.watch('progress')}%)</Label>
              <Input
                id="progress"
                type="range"
                min={0}
                max={100}
                step={5}
                className="h-9 cursor-pointer"
                {...form.register('progress')}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="budget">Budget</Label>
              <Input id="budget" type="number" min={0} step="0.01" placeholder="0.00" {...form.register('budget')} />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="tags">Tags</Label>
            <Input id="tags" placeholder="design, q3, internal" {...form.register('tags')} />
            <p className="text-xs text-muted-foreground">Separate with commas.</p>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={saveProject.isPending}
            >
              Cancel
            </Button>
            <Button type="submit" loading={saveProject.isPending}>
              {isEdit ? 'Save changes' : 'Create project'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
