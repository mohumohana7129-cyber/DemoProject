import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { useEvents } from '@/hooks/useEvents';
import { CollegeEvent } from '@/lib/eventData';
import EventForm from '@/components/admin/EventForm';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import {
  CalendarDays,
  Plus,
  LogOut,
  LayoutDashboard,
  Calendar,
  FileText,
  Clock,
  XCircle,
  CheckCircle,
  Globe,
  Pencil,
  Send,
  Image as ImageIcon,
  MessageSquare,
} from 'lucide-react';

/* ─── helpers ─── */
const reviewBadge = (status?: string) => {
  switch (status) {
    case 'Draft':
      return <Badge className="bg-gray-500/10 text-gray-600 border-gray-500/20 text-xs">Draft</Badge>;
    case 'Pending Admin Review':
      return <Badge className="bg-orange-500/10 text-orange-600 border-orange-500/20 text-xs">Pending Admin</Badge>;
    case 'Pending Reviewer Approval':
      return <Badge className="bg-blue-500/10 text-blue-600 border-blue-500/20 text-xs">Pending Reviewer</Badge>;
    case 'Approved':
      return <Badge className="bg-green-500/10 text-green-600 border-green-500/20 text-xs">Approved</Badge>;
    case 'Rejected':
      return <Badge className="bg-red-500/10 text-red-600 border-red-500/20 text-xs">Rejected</Badge>;
    default:
      return <Badge variant="outline" className="text-xs">{status ?? 'Unknown'}</Badge>;
  }
};

const publishBadge = (status?: string) =>
  status === 'Posted'
    ? <Badge className="bg-purple-500/10 text-purple-600 border-purple-500/20 text-xs">Posted</Badge>
    : <Badge variant="outline" className="text-xs">Not Posted</Badge>;

/* ─── event card ─── */
interface EventCardProps {
  event: CollegeEvent;
  actions?: React.ReactNode;
  showComments?: boolean;
  onViewPoster?: (url: string) => void;
}
const EventRow = ({ event, actions, showComments, onViewPoster }: EventCardProps) => (
  <Card>
    <CardContent className="p-4">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="space-y-1 flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium truncate">{event.title}</span>
            {reviewBadge(event.reviewStatus)}
            {event.publishStatus === 'Posted' && publishBadge(event.publishStatus)}
          </div>
          <p className="text-sm text-muted-foreground line-clamp-2">{event.description}</p>
          <div className="flex flex-wrap gap-3 text-xs text-muted-foreground pt-1">
            <span>{new Date(event.date).toLocaleDateString()} at {event.time}</span>
            <span>{event.venue}</span>
            <span>{event.organizer}</span>
          </div>
          {event.posterUrl && onViewPoster && (
            <button
              className="flex items-center gap-1 text-xs text-primary hover:underline mt-1"
              onClick={() => onViewPoster(event.posterUrl!)}
            >
              <ImageIcon className="w-3 h-3" /> View Poster
            </button>
          )}
          {showComments && (event.adminComments || event.reviewerComments) && (
            <div className="mt-2 space-y-1.5">
              {event.adminComments && (
                <div className="bg-orange-50 dark:bg-orange-950/20 border border-orange-200 dark:border-orange-800 rounded p-2 text-xs">
                  <span className="font-semibold text-orange-700 dark:text-orange-400">Admin: </span>
                  <span className="text-foreground">{event.adminComments}</span>
                </div>
              )}
              {event.reviewerComments && (
                <div className="bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800 rounded p-2 text-xs">
                  <span className="font-semibold text-red-700 dark:text-red-400">Reviewer: </span>
                  <span className="text-foreground">{event.reviewerComments}</span>
                </div>
              )}
            </div>
          )}
        </div>
        {actions && <div className="flex flex-wrap gap-2 shrink-0">{actions}</div>}
      </div>
    </CardContent>
  </Card>
);

/* ─── main component ─── */
const OrganizerPanel = () => {
  const { logout, currentUser } = useAdminAuth();
  const navigate = useNavigate();
  const { events, addEvent, updateEvent, deleteEvent } = useEvents();
  const [showEventForm, setShowEventForm] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CollegeEvent | null>(null);
  const [posterPreview, setPosterPreview] = useState<string | null>(null);
  const [detailEvent, setDetailEvent] = useState<CollegeEvent | null>(null);

  /* filtered views */
  const myEvents = useMemo(() => {
    if (!currentUser) return [];
    return events.filter(e => e.createdBy === currentUser.email);
  }, [events, currentUser]);

  const drafts        = useMemo(() => myEvents.filter(e => e.reviewStatus === 'Draft' || !e.reviewStatus), [myEvents]);
  const sentForReview = useMemo(() => myEvents.filter(e => e.reviewStatus === 'Pending Admin Review' || e.reviewStatus === 'Pending Reviewer Approval'), [myEvents]);
  const rejected      = useMemo(() => myEvents.filter(e => e.reviewStatus === 'Rejected'), [myEvents]);
  const approved      = useMemo(() => myEvents.filter(e => e.reviewStatus === 'Approved' && e.publishStatus !== 'Posted'), [myEvents]);
  const posted        = useMemo(() => myEvents.filter(e => e.publishStatus === 'Posted'), [myEvents]);

  const handleLogout = () => { logout(); navigate('/organiser-login'); };

  /* create event */
  const handleCreateEvent = (data: Omit<CollegeEvent, 'id'>, submitMode?: 'draft' | 'review' | 'save') => {
    const isReview = submitMode === 'review';
    addEvent({
      ...data,
      createdBy: currentUser?.email || '',
      lastUpdatedBy: currentUser?.email || '',
      lastUpdatedAt: new Date().toISOString(),
      reviewStatus: isReview ? 'Pending Admin Review' : 'Draft',
      publishStatus: 'Not Posted',
      submittedDate: isReview ? new Date().toISOString() : undefined,
    });
    setShowEventForm(false);
    toast.success(isReview ? 'Event sent for admin review!' : 'Event saved as draft!');
  };

  /* edit / update event */
  const handleUpdateEvent = (data: Omit<CollegeEvent, 'id'>, submitMode?: 'draft' | 'review' | 'save') => {
    if (!editingEvent) return;
    const isReview = submitMode === 'review';
    updateEvent(editingEvent.id, {
      ...data,
      lastUpdatedBy: currentUser?.email || '',
      lastUpdatedAt: new Date().toISOString(),
      reviewStatus: isReview ? 'Pending Admin Review' : (submitMode === 'draft' ? 'Draft' : data.reviewStatus),
      submittedDate: isReview ? new Date().toISOString() : data.submittedDate,
      // Clear old rejection comments when resubmitting
      adminComments: isReview ? '' : data.adminComments,
      reviewerComments: isReview ? '' : data.reviewerComments,
    });
    setEditingEvent(null);
    toast.success(isReview ? 'Event resubmitted for review!' : 'Event updated!');
  };

  /* send a draft for review (without opening edit form) */
  const handleSendForReview = (eventId: string) => {
    updateEvent(eventId, {
      reviewStatus: 'Pending Admin Review',
      submittedDate: new Date().toISOString(),
      lastUpdatedBy: currentUser?.email || '',
      lastUpdatedAt: new Date().toISOString(),
    });
    toast.success('Event sent for admin review!');
  };

  /* post approved event */
  const handlePostEvent = (eventId: string) => {
    updateEvent(eventId, {
      publishStatus: 'Posted',
      postedDate: new Date().toISOString(),
      lastUpdatedBy: currentUser?.email || '',
      lastUpdatedAt: new Date().toISOString(),
    });
    toast.success('Event published successfully!');
  };

  const handleDelete = (id: string) => {
    deleteEvent(id);
    toast.success('Event deleted.');
  };

  /* stat cards */
  const stats = [
    { label: 'Drafts',          value: drafts.length,        icon: FileText,      color: 'text-gray-500' },
    { label: 'Under Review',    value: sentForReview.length, icon: Clock,         color: 'text-orange-500' },
    { label: 'Rejected',        value: rejected.length,      icon: XCircle,       color: 'text-red-500' },
    { label: 'Approved',        value: approved.length,      icon: CheckCircle,   color: 'text-green-500' },
    { label: 'Posted',          value: posted.length,        icon: Globe,         color: 'text-purple-500' },
  ];

  const emptyState = (msg: string) => (
    <div className="text-center py-10 bg-muted/30 rounded-lg">
      <p className="text-muted-foreground text-sm">{msg}</p>
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card sticky top-0 z-50">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl gradient-hero flex items-center justify-center">
              <LayoutDashboard className="w-5 h-5 text-primary-foreground" />
            </div>
            <div>
              <h1 className="font-bold text-lg">Organizer Panel</h1>
              <p className="text-xs text-muted-foreground">{currentUser?.email}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="outline" size="sm" onClick={() => navigate('/home')}>
              <Calendar className="w-4 h-4 mr-2" />
              Back to Website
            </Button>
            <Button variant="ghost" size="sm" onClick={handleLogout}>
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mb-8">
          {stats.map(({ label, value, icon: Icon, color }) => (
            <Card key={label}>
              <CardHeader className="flex flex-row items-center justify-between pb-1 pt-3 px-4">
                <CardTitle className="text-xs font-medium text-muted-foreground">{label}</CardTitle>
                <Icon className={`w-4 h-4 ${color}`} />
              </CardHeader>
              <CardContent className="px-4 pb-3">
                <div className="text-2xl font-bold">{value}</div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Create button */}
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold">My Events</h2>
          <Button onClick={() => setShowEventForm(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Create Event
          </Button>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="drafts" className="space-y-4">
          <TabsList className="flex-wrap h-auto gap-1">
            <TabsTrigger value="drafts" className="gap-1.5">
              <FileText className="w-3.5 h-3.5" /> Drafts
              {drafts.length > 0 && <span className="ml-1 bg-muted text-muted-foreground text-[10px] px-1.5 py-0.5 rounded-full">{drafts.length}</span>}
            </TabsTrigger>
            <TabsTrigger value="review" className="gap-1.5">
              <Clock className="w-3.5 h-3.5" /> Sent for Review
              {sentForReview.length > 0 && <span className="ml-1 bg-orange-100 text-orange-600 text-[10px] px-1.5 py-0.5 rounded-full">{sentForReview.length}</span>}
            </TabsTrigger>
            <TabsTrigger value="rejected" className="gap-1.5">
              <XCircle className="w-3.5 h-3.5" /> Rejected
              {rejected.length > 0 && <span className="ml-1 bg-red-100 text-red-600 text-[10px] px-1.5 py-0.5 rounded-full">{rejected.length}</span>}
            </TabsTrigger>
            <TabsTrigger value="approved" className="gap-1.5">
              <CheckCircle className="w-3.5 h-3.5" /> Approved
              {approved.length > 0 && <span className="ml-1 bg-green-100 text-green-600 text-[10px] px-1.5 py-0.5 rounded-full">{approved.length}</span>}
            </TabsTrigger>
            <TabsTrigger value="posted" className="gap-1.5">
              <Globe className="w-3.5 h-3.5" /> Posted
              {posted.length > 0 && <span className="ml-1 bg-purple-100 text-purple-600 text-[10px] px-1.5 py-0.5 rounded-full">{posted.length}</span>}
            </TabsTrigger>
          </TabsList>

          {/* ── Drafts ── */}
          <TabsContent value="drafts" className="space-y-3">
            <p className="text-sm text-muted-foreground">Events saved as drafts. Send them for review when ready.</p>
            {drafts.length === 0 ? emptyState('No draft events. Create one to get started!') : (
              drafts.map(event => (
                <EventRow key={event.id} event={event} onViewPoster={url => setPosterPreview(url)}
                  actions={<>
                    <Button size="sm" variant="outline" onClick={() => setEditingEvent(event)}>
                      <Pencil className="w-3.5 h-3.5 mr-1" /> Edit
                    </Button>
                    <Button size="sm" onClick={() => handleSendForReview(event.id)}>
                      <Send className="w-3.5 h-3.5 mr-1" /> Send for Review
                    </Button>
                    <Button size="sm" variant="destructive" onClick={() => handleDelete(event.id)}>Delete</Button>
                  </>}
                />
              ))
            )}
          </TabsContent>

          {/* ── Sent for Review ── */}
          <TabsContent value="review" className="space-y-3">
            <p className="text-sm text-muted-foreground">Events currently being reviewed by Admin or Reviewer.</p>
            {sentForReview.length === 0 ? emptyState('No events currently under review.') : (
              sentForReview.map(event => (
                <EventRow key={event.id} event={event} onViewPoster={url => setPosterPreview(url)} />
              ))
            )}
          </TabsContent>

          {/* ── Rejected ── */}
          <TabsContent value="rejected" className="space-y-3">
            <p className="text-sm text-muted-foreground">Events rejected by Admin or Reviewer. Review the feedback and edit before resubmitting.</p>
            {rejected.length === 0 ? emptyState('No rejected events.') : (
              rejected.map(event => (
                <EventRow key={event.id} event={event} showComments onViewPoster={url => setPosterPreview(url)}
                  actions={<>
                    <Button size="sm" variant="outline" onClick={() => setDetailEvent(event)}>
                      <MessageSquare className="w-3.5 h-3.5 mr-1" /> View Feedback
                    </Button>
                    <Button size="sm" onClick={() => setEditingEvent(event)}>
                      <Pencil className="w-3.5 h-3.5 mr-1" /> Edit & Resubmit
                    </Button>
                  </>}
                />
              ))
            )}
          </TabsContent>

          {/* ── Approved ── */}
          <TabsContent value="approved" className="space-y-3">
            <p className="text-sm text-muted-foreground">Events approved by Reviewer. Click "Post Event" to publish them publicly.</p>
            {approved.length === 0 ? emptyState('No approved events ready to post.') : (
              approved.map(event => (
                <EventRow key={event.id} event={event} onViewPoster={url => setPosterPreview(url)}
                  actions={<>
                    <Button size="sm" className="bg-purple-600 hover:bg-purple-700" onClick={() => handlePostEvent(event.id)}>
                      <Globe className="w-3.5 h-3.5 mr-1" /> Post Event
                    </Button>
                  </>}
                />
              ))
            )}
          </TabsContent>

          {/* ── Posted ── */}
          <TabsContent value="posted" className="space-y-3">
            <p className="text-sm text-muted-foreground">Events visible to all students in the public event listings.</p>
            {posted.length === 0 ? emptyState('No posted events yet.') : (
              posted.map(event => (
                <EventRow key={event.id} event={event} onViewPoster={url => setPosterPreview(url)}
                  actions={<>
                    <span className="text-xs text-muted-foreground self-center">
                      {event.postedDate ? `Posted ${new Date(event.postedDate).toLocaleDateString()}` : 'Posted'}
                    </span>
                  </>}
                />
              ))
            )}
          </TabsContent>
        </Tabs>
      </main>

      {/* Create Dialog */}
      <Dialog open={showEventForm} onOpenChange={setShowEventForm}>
        <DialogContent className="max-w-2xl">
          <EventForm
            onSubmit={handleCreateEvent}
            onCancel={() => setShowEventForm(false)}
            userRole="organizer"
          />
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={!!editingEvent} onOpenChange={(open) => !open && setEditingEvent(null)}>
        <DialogContent className="max-w-2xl">
          <EventForm
            event={editingEvent}
            onSubmit={handleUpdateEvent}
            onCancel={() => setEditingEvent(null)}
            userRole="organizer"
          />
        </DialogContent>
      </Dialog>

      {/* Poster Preview */}
      <Dialog open={!!posterPreview} onOpenChange={(open) => !open && setPosterPreview(null)}>
        <DialogContent className="max-w-3xl flex justify-center bg-transparent border-none shadow-none">
          {posterPreview && (
            <img src={posterPreview} alt="Event Poster" className="max-h-[80vh] object-contain rounded-lg shadow-xl bg-background" />
          )}
        </DialogContent>
      </Dialog>

      {/* Event Detail / Feedback Dialog */}
      <Dialog open={!!detailEvent} onOpenChange={(open) => !open && setDetailEvent(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Review Feedback — {detailEvent?.title}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-muted-foreground">Review Status:</span>
              {reviewBadge(detailEvent?.reviewStatus)}
            </div>
            {detailEvent?.adminComments && (
              <div>
                <p className="text-sm font-semibold text-orange-600 mb-1">Admin Comments:</p>
                <div className="bg-orange-50 dark:bg-orange-950/20 border border-orange-200 dark:border-orange-800 rounded p-3 text-sm">
                  {detailEvent.adminComments}
                </div>
              </div>
            )}
            {detailEvent?.reviewerComments && (
              <div>
                <p className="text-sm font-semibold text-red-600 mb-1">Reviewer Comments:</p>
                <div className="bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800 rounded p-3 text-sm">
                  {detailEvent.reviewerComments}
                </div>
              </div>
            )}
            {!detailEvent?.adminComments && !detailEvent?.reviewerComments && (
              <p className="text-sm text-muted-foreground">No comments provided.</p>
            )}
            <div className="flex gap-2 pt-2">
              <Button className="flex-1" onClick={() => { setEditingEvent(detailEvent); setDetailEvent(null); }}>
                <Pencil className="w-3.5 h-3.5 mr-1" /> Edit & Resubmit
              </Button>
              <Button variant="outline" onClick={() => setDetailEvent(null)}>Close</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default OrganizerPanel;
