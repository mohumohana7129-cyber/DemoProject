import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { useEvents } from '@/hooks/useEvents';
import { CollegeEvent } from '@/lib/eventData';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
  DialogDescription, DialogFooter,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import {
  CheckSquare, LogOut, FileText, CheckCircle, XCircle,
  Clock, Image as ImageIcon, ZoomIn,
} from 'lucide-react';

/* ─── helper badges ─── */
const reviewBadge = (status?: string) => {
  switch (status) {
    case 'Pending Reviewer Approval':
      return <Badge className="bg-yellow-500/10 text-yellow-600 border-yellow-500/20 text-xs">Pending Review</Badge>;
    case 'Approved':
      return <Badge className="bg-green-500/10 text-green-600 border-green-500/20 text-xs">Approved</Badge>;
    case 'Rejected':
      return <Badge className="bg-red-500/10 text-red-600 border-red-500/20 text-xs">Rejected</Badge>;
    default:
      return <Badge variant="outline" className="text-xs">{status ?? '—'}</Badge>;
  }
};

/* ─── compact event row ─── */
interface EventRowProps {
  event: CollegeEvent;
  actions?: React.ReactNode;
  showReviewerComments?: boolean;
  onViewPoster?: (url: string) => void;
}
const EventRow = ({ event, actions, showReviewerComments, onViewPoster }: EventRowProps) => (
  <Card>
    <CardContent className="p-4">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="space-y-1 flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium truncate">{event.title}</span>
            {reviewBadge(event.reviewStatus)}
          </div>
          <p className="text-sm text-muted-foreground line-clamp-2">{event.description}</p>
          <div className="flex flex-wrap gap-3 text-xs text-muted-foreground pt-1">
            <span>{new Date(event.date).toLocaleDateString()} at {event.time}</span>
            <span>{event.venue}</span>
            <span>Organizer: {event.organizer}</span>
            <span className="text-primary">By: {event.createdBy}</span>
          </div>

          {/* Clickable poster thumbnail */}
          {event.posterUrl && (
            <button
              className="mt-2 group relative inline-block rounded overflow-hidden border border-border hover:border-primary transition-colors"
              onClick={() => onViewPoster?.(event.posterUrl!)}
              title="Click to view full-size poster"
            >
              <img
                src={event.posterUrl}
                alt="Event Poster"
                className="w-auto max-h-28 object-contain group-hover:opacity-80 transition-opacity"
              />
              <span className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 bg-black/40 transition-opacity">
                <ZoomIn className="w-6 h-6 text-white" />
              </span>
            </button>
          )}

          {showReviewerComments && event.reviewerComments && (
            <div className="mt-2 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800 rounded p-2 text-xs">
              <span className="font-semibold text-red-700 dark:text-red-400">Reviewer Comments: </span>
              <span>{event.reviewerComments}</span>
            </div>
          )}

          {/* Admin comments forwarded with the event */}
          {event.adminComments && (
            <div className="mt-1 bg-orange-50 dark:bg-orange-950/20 border border-orange-200 dark:border-orange-800 rounded p-2 text-xs">
              <span className="font-semibold text-orange-700 dark:text-orange-400">Admin Notes: </span>
              <span>{event.adminComments}</span>
            </div>
          )}
        </div>
        {actions && (
          <div className="flex flex-wrap gap-2 shrink-0">{actions}</div>
        )}
      </div>
    </CardContent>
  </Card>
);

/* ─── main component ─── */
const ReviewerDashboard = () => {
  const { logout, currentUser } = useAdminAuth();
  const navigate = useNavigate();
  const { events, updateEvent } = useEvents();

  const [selectedEvent, setSelectedEvent] = useState<CollegeEvent | null>(null);
  const [reviewerComments, setReviewerComments] = useState('');
  const [reviewAction, setReviewAction] = useState<'approve' | 'reject' | null>(null);
  const [posterPreview, setPosterPreview] = useState<string | null>(null);

  /* ── filtered lists ── */
  const pendingEvents  = useMemo(() => events.filter(e => e.reviewStatus === 'Pending Reviewer Approval'), [events]);
  const approvedEvents = useMemo(() => events.filter(e => e.reviewStatus === 'Approved'), [events]);
  const rejectedEvents = useMemo(() => events.filter(e => e.reviewStatus === 'Rejected'), [events]);

  const handleLogout = () => { logout(); navigate('/reviewer-login'); };

  const openReviewDialog = (event: CollegeEvent, action: 'approve' | 'reject') => {
    setSelectedEvent(event);
    setReviewerComments('');
    setReviewAction(action);
  };

  const handleReviewSubmit = () => {
    if (!selectedEvent || !reviewAction) return;
    if (reviewAction === 'reject' && !reviewerComments.trim()) {
      toast.error('Comments are required when rejecting an event.');
      return;
    }
    const newStatus = reviewAction === 'approve' ? 'Approved' : 'Rejected';
    updateEvent(selectedEvent.id, {
      reviewStatus: newStatus,
      reviewerComments: reviewerComments.trim() || undefined,
      approvedDate: reviewAction === 'approve' ? new Date().toISOString() : undefined,
      lastUpdatedBy: currentUser?.email || '',
      lastUpdatedAt: new Date().toISOString(),
    });
    toast.success(`Event ${newStatus.toLowerCase()} successfully.`);
    setSelectedEvent(null);
    setReviewAction(null);
  };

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
              <CheckSquare className="w-5 h-5 text-primary-foreground" />
            </div>
            <div>
              <h1 className="font-bold text-lg">Reviewer Dashboard</h1>
              <p className="text-xs text-muted-foreground">{currentUser?.email}</p>
            </div>
          </div>
          <Button variant="ghost" size="sm" onClick={handleLogout}>
            <LogOut className="w-4 h-4 mr-2" />
            Logout
          </Button>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {/* Stat cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Pending Review</CardTitle>
              <Clock className="w-4 h-4 text-yellow-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{pendingEvents.length}</div>
              <p className="text-xs text-muted-foreground mt-1">Awaiting your decision</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Approved</CardTitle>
              <CheckCircle className="w-4 h-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{approvedEvents.length}</div>
              <p className="text-xs text-muted-foreground mt-1">Events you approved</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Rejected</CardTitle>
              <XCircle className="w-4 h-4 text-red-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{rejectedEvents.length}</div>
              <p className="text-xs text-muted-foreground mt-1">Events you rejected</p>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="pending" className="space-y-4">
          <TabsList>
            <TabsTrigger value="pending" className="gap-2">
              <Clock className="w-4 h-4" />
              Pending Review
              {pendingEvents.length > 0 && (
                <span className="ml-1 bg-yellow-100 text-yellow-600 text-[10px] px-1.5 py-0.5 rounded-full">{pendingEvents.length}</span>
              )}
            </TabsTrigger>
            <TabsTrigger value="approved" className="gap-2">
              <CheckCircle className="w-4 h-4" />
              Approved
              {approvedEvents.length > 0 && (
                <span className="ml-1 bg-green-100 text-green-600 text-[10px] px-1.5 py-0.5 rounded-full">{approvedEvents.length}</span>
              )}
            </TabsTrigger>
            <TabsTrigger value="rejected" className="gap-2">
              <XCircle className="w-4 h-4" />
              Rejected
              {rejectedEvents.length > 0 && (
                <span className="ml-1 bg-red-100 text-red-600 text-[10px] px-1.5 py-0.5 rounded-full">{rejectedEvents.length}</span>
              )}
            </TabsTrigger>
          </TabsList>

          {/* ── Pending ── */}
          <TabsContent value="pending" className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Review these events and approve or reject them. Click the poster thumbnail to preview it full-size.
            </p>
            {pendingEvents.length === 0 ? emptyState('No events pending your review.') : (
              pendingEvents.map(event => (
                <EventRow key={event.id} event={event} onViewPoster={url => setPosterPreview(url)}
                  actions={<>
                    <Button size="sm" className="bg-green-600 hover:bg-green-700" onClick={() => openReviewDialog(event, 'approve')}>
                      <CheckCircle className="w-3.5 h-3.5 mr-1" /> Approve
                    </Button>
                    <Button size="sm" variant="destructive" onClick={() => openReviewDialog(event, 'reject')}>
                      <XCircle className="w-3.5 h-3.5 mr-1" /> Reject
                    </Button>
                  </>}
                />
              ))
            )}
          </TabsContent>

          {/* ── Approved ── */}
          <TabsContent value="approved" className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Events you approved. The organizer will see these as "Ready to Post" and can publish them.
            </p>
            {approvedEvents.length === 0 ? emptyState('No approved events yet.') : (
              approvedEvents.map(event => (
                <EventRow key={event.id} event={event} onViewPoster={url => setPosterPreview(url)} />
              ))
            )}
          </TabsContent>

          {/* ── Rejected ── */}
          <TabsContent value="rejected" className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Events you rejected with feedback. Organizers can edit and resubmit.
            </p>
            {rejectedEvents.length === 0 ? emptyState('No rejected events.') : (
              rejectedEvents.map(event => (
                <EventRow key={event.id} event={event} showReviewerComments onViewPoster={url => setPosterPreview(url)} />
              ))
            )}
          </TabsContent>
        </Tabs>
      </main>

      {/* Review Action Dialog */}
      <Dialog open={!!selectedEvent} onOpenChange={(open) => !open && setSelectedEvent(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {reviewAction === 'approve' ? 'Approve Event' : 'Reject Event'}
            </DialogTitle>
            <DialogDescription>
              {reviewAction === 'approve'
                ? 'The event will be marked as Approved. The organizer can then choose to post it publicly.'
                : 'Please provide comments explaining why this event is being rejected.'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <h4 className="font-medium">{selectedEvent?.title}</h4>
            <div className="space-y-2">
              <label htmlFor="reviewer-comments" className="text-sm font-medium">
                Reviewer Comments{' '}
                {reviewAction === 'reject' && <span className="text-destructive">*</span>}
              </label>
              <Textarea
                id="reviewer-comments"
                value={reviewerComments}
                onChange={e => setReviewerComments(e.target.value)}
                placeholder={reviewAction === 'reject' ? 'Please list required changes...' : 'Optional comments for the organizer...'}
                rows={4}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSelectedEvent(null)}>Cancel</Button>
            <Button
              variant={reviewAction === 'approve' ? 'default' : 'destructive'}
              onClick={handleReviewSubmit}
            >
              Confirm {reviewAction === 'approve' ? 'Approval' : 'Rejection'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Full-size Poster Preview */}
      <Dialog open={!!posterPreview} onOpenChange={(open) => !open && setPosterPreview(null)}>
        <DialogContent className="max-w-3xl flex justify-center bg-transparent border-none shadow-none">
          {posterPreview && (
            <img
              src={posterPreview}
              alt="Event Poster"
              className="max-h-[80vh] object-contain rounded-lg shadow-xl bg-background"
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ReviewerDashboard;
