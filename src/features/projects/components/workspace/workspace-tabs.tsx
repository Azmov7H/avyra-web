'use client';

import dynamic from 'next/dynamic';
import { useTranslations } from 'next-intl';
import { Activity, Eye, FileImage as ImageIcon, FileText, LayoutGrid, Users, Volume2 } from 'lucide-react';

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import type { ProjectRole } from '../../types';
import { workspaceTabLabel } from '../../lib/workspace-labels';
import { AssetsTab } from './assets-tab';
import { UnsavedChangesProvider, useUnsavedChanges } from './unsaved-changes';

/**
 * T20: only the selected tab renders (Radix unmounts the rest), so the other
 * two tabs' modules — the invite form's zod schema and the activity feed's
 * renderers — used to sit in the workspace's first load for code that a visitor
 * behind the default Assets tab never ran. They are split now and fetched on
 * the first click.
 */
const MembersTab = dynamic(() => import('./members-tab').then((mod) => mod.MembersTab), {
    ssr: false,
    loading: () => <TabSkeleton />,
});

const ActivityTab = dynamic(() => import('./activity-tab').then((mod) => mod.ActivityTab), {
    ssr: false,
    loading: () => <TabSkeleton />,
});

// M2-T23: media workspace (lazy — large per-slot components and <audio>).
const MediaTab = dynamic(
    () => import('./media-tab').then((mod) => mod.MediaTab),
    { ssr: false, loading: () => <TabSkeleton /> },
);

// WP1: the scene editor and the project-scoped audio surface stay out of the
// workspace's initial bundle until their own destination is opened.
const ContentTab = dynamic(
    () => import('./content-tab').then((mod) => mod.ContentTab),
    { ssr: false, loading: () => <TabSkeleton /> },
);

const AudioTab = dynamic(
    () => import('./audio-tab').then((mod) => mod.AudioTab),
    { ssr: false, loading: () => <TabSkeleton /> },
);

// The preview panel renders the composition player and the review surface; it
// is only reachable from its own tab, so it belongs on the click, not in the
// workspace's first load (the same rule as the other tabs above).
const PreviewPanel = dynamic(
    () => import('./preview-panel').then((mod) => mod.PreviewPanel),
    { ssr: false, loading: () => <TabSkeleton /> },
);

// WP2: the authenticated ZIP surface lives with the review destination; the
// Assets overview links to it instead of mounting a second export panel.
const ProjectExport = dynamic(
    () => import('./project-export').then((mod) => mod.ProjectExport),
    { ssr: false, loading: () => <TabSkeleton /> },
);

function TabSkeleton() {
    const t = useTranslations('workspace');
    return (
        <div className="space-y-3" role="status" aria-label={t('tabs.loading')}>
            <Skeleton className="h-10 w-64 rounded-lg" />
            <Skeleton className="h-32 w-full rounded-xl" />
        </div>
    );
}

export type WorkspaceTab =
    | 'assets'
    | 'content'
    | 'media'
    | 'audio'
    | 'preview'
    | 'members'
    | 'activity';

export const WORKSPACE_TABS: readonly WorkspaceTab[] = [
    'assets',
    'content',
    'media',
    'audio',
    'preview',
    'members',
    'activity',
];

export function isWorkspaceTab(value: string | null): value is WorkspaceTab {
    return WORKSPACE_TABS.some((tab) => tab === value);
}

/**
 * `video` was a workspace-only shortcut into the advertisement pipeline. The
 * standalone detail route now owns that pipeline; an old deep link lands on
 * Preview, which is a review surface, instead of being silently swapped for
 * Assets.
 */
export function resolveWorkspaceTab(value: string | null): WorkspaceTab {
    if (isWorkspaceTab(value)) return value;
    if (value === 'video') return 'preview';
    return 'assets';
}

interface WorkspaceTabsProps {
    projectId: string;
    role: ProjectRole;
    tab: WorkspaceTab;
    onTabChange: (tab: WorkspaceTab) => void;
}

function WorkspaceTabsInner({ projectId, role, tab, onTabChange }: WorkspaceTabsProps) {
    const t = useTranslations('workspace');
    const { isDirty, confirmLeave } = useUnsavedChanges();

    const handleTabChange = (value: string) => {
        if (!isWorkspaceTab(value) || value === tab) return;
        if (isDirty && !confirmLeave()) return;
        onTabChange(value);
    };

    return (
        <Tabs value={tab} onValueChange={handleTabChange}>
            {/* Phones: icons only. Seven labelled tabs do not fit in 390px and both
                other ways out were worse — a sideways strip hid "Media library" half
                off the edge, and wrapping rows overflowed the list's own 36px height
                and collided with the content below it. Icon-only fits one row, with
                the accessible name kept on each trigger; from `sm` up the labels come
                back and the strip scrolls only if it still needs to. */}
            <TabsList className="h-auto w-full justify-start gap-1 overflow-x-auto bg-transparent p-0">
                <TabsTrigger
                    value="assets"
                    className="h-11 gap-2 px-3 sm:px-4"
                    aria-label={workspaceTabLabel(t, 'assets')}
                >
                    <LayoutGrid className="size-4" aria-hidden="true" />
                    <span className="hidden sm:inline">{workspaceTabLabel(t, 'assets')}</span>
                </TabsTrigger>
                <TabsTrigger
                    value="content"
                    className="h-11 gap-2 px-3 sm:px-4"
                    aria-label={workspaceTabLabel(t, 'content')}
                >
                    <FileText className="size-4" aria-hidden="true" />
                    <span className="hidden sm:inline">{workspaceTabLabel(t, 'content')}</span>
                </TabsTrigger>
                <TabsTrigger
                    value="media"
                    className="h-11 gap-2 px-3 sm:px-4"
                    aria-label={workspaceTabLabel(t, 'media')}
                >
                    <ImageIcon className="size-4" aria-hidden="true" />
                    <span className="hidden sm:inline">{workspaceTabLabel(t, 'media')}</span>
                </TabsTrigger>
                <TabsTrigger
                    value="audio"
                    className="h-11 gap-2 px-3 sm:px-4"
                    aria-label={workspaceTabLabel(t, 'audio')}
                >
                    <Volume2 className="size-4" aria-hidden="true" />
                    <span className="hidden sm:inline">{workspaceTabLabel(t, 'audio')}</span>
                </TabsTrigger>
                {/* P11.3: the Preview stage — a read-only assembly of what the
                    project has. WP1 keeps it review-only. */}
                <TabsTrigger
                    value="preview"
                    className="h-11 gap-2 px-3 sm:px-4"
                    aria-label={workspaceTabLabel(t, 'preview')}
                >
                    <Eye className="size-4" aria-hidden="true" />
                    <span className="hidden sm:inline">{workspaceTabLabel(t, 'preview')}</span>
                </TabsTrigger>
                <TabsTrigger
                    value="members"
                    className="h-11 gap-2 px-3 sm:px-4"
                    aria-label={workspaceTabLabel(t, 'members')}
                >
                    <Users className="size-4" aria-hidden="true" />
                    <span className="hidden sm:inline">{workspaceTabLabel(t, 'members')}</span>
                </TabsTrigger>
                <TabsTrigger
                    value="activity"
                    className="h-11 gap-2 px-3 sm:px-4"
                    aria-label={workspaceTabLabel(t, 'activity')}
                >
                    <Activity className="size-4" aria-hidden="true" />
                    <span className="hidden sm:inline">{workspaceTabLabel(t, 'activity')}</span>
                </TabsTrigger>
            </TabsList>

            <TabsContent value="assets" className="mt-6">
                <AssetsTab projectId={projectId} role={role} />
            </TabsContent>
            <TabsContent value="content" className="mt-6">
                <ContentTab projectId={projectId} role={role} />
            </TabsContent>
            <TabsContent value="media" className="mt-6">
                <MediaTab projectId={projectId} role={role} />
            </TabsContent>
            <TabsContent value="audio" className="mt-6">
                <AudioTab projectId={projectId} role={role} />
            </TabsContent>
            <TabsContent value="preview" className="mt-6">
                <div className="space-y-6">
                    <PreviewPanel projectId={projectId} />
                    <div id="export">
                        <ProjectExport
                            projectId={projectId}
                            title={t('assets.projectTitle')}
                            canManageAllowance={role === 'owner'}
                        />
                    </div>
                </div>
            </TabsContent>
            <TabsContent value="members" className="mt-6">
                <MembersTab projectId={projectId} role={role} />
            </TabsContent>
            <TabsContent value="activity" className="mt-6">
                <ActivityTab projectId={projectId} />
            </TabsContent>
        </Tabs>
    );
}

export function WorkspaceTabs(props: WorkspaceTabsProps) {
    return (
        <UnsavedChangesProvider>
            <WorkspaceTabsInner {...props} />
        </UnsavedChangesProvider>
    );
}
