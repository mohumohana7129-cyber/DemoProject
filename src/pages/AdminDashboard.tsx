import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { useEvents } from '@/hooks/useEvents';
import { CollegeEvent, AvailabilityStatus } from '@/lib/eventData';
import EventForm from '@/components/admin/EventForm';
import EventsTable from '@/components/admin/EventsTable';
import AnalyticsCharts from '@/components/admin/AnalyticsCharts';
import RoleManager from '@/components/admin/RoleManager';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
  DialogDescription, DialogFooter,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import {
  CalendarDays, Users, Building, TrendingUp, Plus, LogOut,
  LayoutDashboard, BarChart3, Calendar, Shield, Clock,
  CheckCircle, XCircle, Send, Image as ImageIcon, FileText, TableProperties,
} from 'lucide-react';

/* ─── helper badges ─── */
const reviewBadge = (status?: string) => {
  switch (status) {
    case 'Draft':
      return <Badge className="bg-gray-500/10 text-gray-600 border-gray-500/20 text-xs">Draft</Badge>;
    case 'Pending Admin Review':
      return <Badge className="bg-orange-500/10 text-orange-600 border-orange-500/20 text-xs">Pending Admin</Badge>;
    case 'Pending Reviewer Approval':
      return <Badge className="bg-blue-500/10 text-blue-600 border-blue-500/20 text-xs">Forwarded to Reviewer</Badge>;
    case 'Approved':
      return <Badge className="bg-green-500/10 text-green-600 border-green-500/20 text-xs">Approved</Badge>;
    case 'Rejected':
      return <Badge className="bg-red-500/10 text-red-600 border-red-500/20 text-xs">Rejected</Badge>;
    default:
      return <Badge variant="outline" className="text-xs">{status ?? '—'}</Badge>;
  }
};

/* ─── compact event row card ─── */
interface EventRowProps {
  event: CollegeEvent;
  actions?: React.ReactNode;
  showComments?: boolean;
  onViewPoster?: (url: string) => void;
}
const EventRow = ({ event, actions, showComments, onViewPoster }: EventRowProps) => (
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
            <span className="text-primary">By: {event.createdBy}</span>
          </div>
          {event.posterUrl && onViewPoster && (
            <button
              className="flex items-center gap-1 text-xs text-primary hover:underline mt-1"
              onClick={() => onViewPoster(event.posterUrl!)}
            >
              <ImageIcon className="w-3 h-3" /> View Poster
            </button>
          )}
          {showComments && event.adminComments && (
            <div className="mt-2 bg-orange-50 dark:bg-orange-950/20 border border-orange-200 dark:border-orange-800 rounded p-2 text-xs">
              <span className="font-semibold text-orange-700 dark:text-orange-400">Admin Comments: </span>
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
const AdminDashboard = () => {
  const { logout, currentUser } = useAdminAuth();
  const navigate = useNavigate();
  const { events, addEvent, updateEvent, deleteEvent, isLoading } = useEvents();
  const [showEventForm, setShowEventForm] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CollegeEvent | null>(null);
  const [posterPreview, setPosterPreview] = useState<string | null>(null);

  // Reject dialog state
  const [rejectTarget, setRejectTarget] = useState<CollegeEvent | null>(null);
  const [rejectComment, setRejectComment] = useState('');

  /* ── filtered lists ── */
  const pendingAdminReview   = useMemo(() => events.filter(e => e.reviewStatus === 'Pending Admin Review'), [events]);
  const forwardedToReviewer  = useMemo(() => events.filter(e => e.reviewStatus === 'Pending Reviewer Approval'), [events]);
  const rejectedEvents       = useMemo(() => events.filter(e => e.reviewStatus === 'Rejected'), [events]);
  // "Drafts submitted by organizers" means any Draft created by non-admin
  const organizerDrafts      = useMemo(() => events.filter(e =>
    (e.reviewStatus === 'Draft' || !e.reviewStatus) && e.createdBy !== currentUser?.email
  ), [events, currentUser]);

  /* ── analytics ── */
  const analytics = useMemo(() => {
    const totalEvents = events.length;
    const totalRegistrations = events.reduce((sum, e) => sum + e.attendees, 0);
    const uniqueDepartments = new Set(events.map(e => e.department)).size;
    const now = new Date();
    const eventsThisMonth = events.filter(e => {
      const d = new Date(e.date);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    }).length;
    return { totalEvents, totalRegistrations, uniqueDepartments, eventsThisMonth };
  }, [events]);

  const handleLogout = () => { logout(); navigate('/admin-login'); };

  /* ── create event (admin-direct, sets Approved+Posted) ── */
  const handleCreateEvent = (data: Omit<CollegeEvent, 'id'>) => {
    addEvent({
      ...data,
      createdBy: currentUser?.email || 'admin@college.edu',
      lastUpdatedBy: currentUser?.email || 'admin@college.edu',
      lastUpdatedAt: new Date().toISOString(),
      reviewStatus: 'Approved',
      publishStatus: 'Posted',
      approvedDate: new Date().toISOString(),
      postedDate: new Date().toISOString(),
    });
    setShowEventForm(false);
    toast.success('Event created and published directly!');
  };

  /* ── edit any event (admin can edit all, preserve publishStatus for posted) ── */
  const handleUpdateEvent = (data: Omit<CollegeEvent, 'id'>) => {
    if (!editingEvent) return;
    updateEvent(editingEvent.id, {
      ...data,
      // Preserve the publish/review workflow status — only update content fields
      reviewStatus: editingEvent.reviewStatus,
      publishStatus: editingEvent.publishStatus,
      adminComments: editingEvent.adminComments,
      reviewerComments: editingEvent.reviewerComments,
      submittedDate: editingEvent.submittedDate,
      approvedDate: editingEvent.approvedDate,
      postedDate: editingEvent.postedDate,
      lastUpdatedBy: currentUser?.email || 'admin@college.edu',
      lastUpdatedAt: new Date().toISOString(),
    });
    setEditingEvent(null);
    toast.success('Event updated successfully!');
  };

  /* ── approve & forward to reviewer ── */
  const handleApproveForward = (event: CollegeEvent) => {
    updateEvent(event.id, {
      reviewStatus: 'Pending Reviewer Approval',
      lastUpdatedBy: currentUser?.email || '',
      lastUpdatedAt: new Date().toISOString(),
    });
    toast.success('Event forwarded to Reviewer.');
  };

  /* ── reject with comment ── */
  const openRejectDialog = (event: CollegeEvent) => {
    setRejectTarget(event);
    setRejectComment('');
  };

  const handleConfirmReject = () => {
    if (!rejectTarget) return;
    if (!rejectComment.trim()) {
      toast.error('Please provide a reason for rejection.');
      return;
    }
    updateEvent(rejectTarget.id, {
      reviewStatus: 'Rejected',
      adminComments: rejectComment.trim(),
      lastUpdatedBy: currentUser?.email || '',
      lastUpdatedAt: new Date().toISOString(),
    });
    toast.success('Event rejected with comments.');
    setRejectTarget(null);
    setRejectComment('');
  };

  const handleDeleteEvent = (id: string) => {
    deleteEvent(id);
    toast.success('Event deleted.');
  };

  const handleEditClick = (event: CollegeEvent) => {
    setEditingEvent(event);
  };

  const emptyState = (msg: string) => (
    <div className="text-center py-10 bg-muted/30 rounded-lg">
      <p className="text-muted-foreground text-sm">{msg}</p>
    </div>
  );

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Loading dashboard...</p>
        </div>
      </div>
    );
  }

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
              <h1 className="font-bold text-lg">Admin Dashboard</h1>
              <p className="text-xs text-muted-foreground">Manage events &amp; analytics</p>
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
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Events</CardTitle>
              <CalendarDays className="w-4 h-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{analytics.totalEvents}</div>
              <p className="text-xs text-muted-foreground mt-1">All time</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Registrations</CardTitle>
              <Users className="w-4 h-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{analytics.totalRegistrations.toLocaleString()}</div>
              <p className="text-xs text-muted-foreground mt-1">Across all events</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Departments</CardTitle>
              <Building className="w-4 h-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{analytics.uniqueDepartments}</div>
              <p className="text-xs text-muted-foreground mt-1">Active departments</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">This Month</CardTitle>
              <TrendingUp className="w-4 h-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{analytics.eventsThisMonth}</div>
              <p className="text-xs text-muted-foreground mt-1">Events scheduled</p>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="review" className="space-y-6">
          <TabsList className="flex-wrap h-auto gap-1">
            <TabsTrigger value="events" className="gap-2">
              <TableProperties className="w-4 h-4" />
              Event Management
            </TabsTrigger>
            <TabsTrigger value="review" className="gap-2">
              <Clock className="w-4 h-4" />
              Review Queue
              {pendingAdminReview.length > 0 && (
                <span className="ml-1 bg-orange-100 text-orange-600 text-[10px] px-1.5 py-0.5 rounded-full">{pendingAdminReview.length}</span>
              )}
            </TabsTrigger>
            <TabsTrigger value="drafts" className="gap-2">
              <FileText className="w-4 h-4" />
              Organizer Drafts
              {organizerDrafts.length > 0 && (
                <span className="ml-1 bg-gray-200 text-gray-600 text-[10px] px-1.5 py-0.5 rounded-full">{organizerDrafts.length}</span>
              )}
            </TabsTrigger>
            <TabsTrigger value="forwarded" className="gap-2">
              <Send className="w-4 h-4" />
              Forwarded to Reviewer
              {forwardedToReviewer.length > 0 && (
                <span className="ml-1 bg-blue-100 text-blue-600 text-[10px] px-1.5 py-0.5 rounded-full">{forwardedToReviewer.length}</span>
              )}
            </TabsTrigger>
            <TabsTrigger value="rejected" className="gap-2">
              <XCircle className="w-4 h-4" />
              Rejected
              {rejectedEvents.length > 0 && (
                <span className="ml-1 bg-red-100 text-red-600 text-[10px] px-1.5 py-0.5 rounded-full">{rejectedEvents.length}</span>
              )}
            </TabsTrigger>
            <TabsTrigger value="analytics" className="gap-2">
              <BarChart3 className="w-4 h-4" />
              Analytics
            </TabsTrigger>
            <TabsTrigger value="roles" className="gap-2">
              <Shield className="w-4 h-4" />
              Role Management
            </TabsTrigger>
          </TabsList>

          {/* ── Event Management (full table, all events) ── */}
          <TabsContent value="events" className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-semibold">Event Management</h2>
                <p className="text-sm text-muted-foreground">View, edit, or delete any event across all statuses.</p>
              </div>
              <Button onClick={() => setShowEventForm(true)}>
                <Plus className="w-4 h-4 mr-2" /> Create Event
              </Button>
            </div>
            <EventsTable
              events={events}
              onEdit={handleEditClick}
              onDelete={handleDeleteEvent}
              onStatusChange={(eventId, status) => {
                updateEvent(eventId, {
                  availabilityStatus: status,
                  lastUpdatedBy: currentUser?.email || '',
                  lastUpdatedAt: new Date().toISOString(),
                });
              }}
              userRole="admin"
            />
          </TabsContent>

          {/* ── Pending Admin Review ── */}
          <TabsContent value="review" className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-semibold">Pending Admin Review</h2>
                <p className="text-sm text-muted-foreground">Events submitted by organizers awaiting your review.</p>
              </div>
              <Button onClick={() => setShowEventForm(true)}>
                <Plus className="w-4 h-4 mr-2" /> Create Event
              </Button>
            </div>
            {pendingAdminReview.length === 0 ? emptyState('No events pending admin review.') : (
              <div className="space-y-3">
                {pendingAdminReview.map(event => (
                  <EventRow key={event.id} event={event} onViewPoster={url => setPosterPreview(url)}
                    actions={<>
                      <Button size="sm" className="bg-green-600 hover:bg-green-700" onClick={() => handleApproveForward(event)}>
                        <CheckCircle className="w-3.5 h-3.5 mr-1" /> Approve &amp; Forward
                      </Button>
                      <Button size="sm" variant="destructive" onClick={() => openRejectDialog(event)}>
                        <XCircle className="w-3.5 h-3.5 mr-1" /> Reject
                      </Button>
                    </>}
                  />
                ))}
              </div>
            )}
          </TabsContent>

          {/* ── Organizer Drafts ── */}
          <TabsContent value="drafts" className="space-y-4">
            <h2 className="text-xl font-semibold">Organizer Drafts</h2>
            <p className="text-sm text-muted-foreground">Draft events saved by organizers (not yet submitted for review).</p>
            {organizerDrafts.length === 0 ? emptyState('No organizer drafts found.') : (
              <div className="space-y-3">
                {organizerDrafts.map(event => (
                  <EventRow key={event.id} event={event} onViewPoster={url => setPosterPreview(url)}
                    actions={<>
                      <Button size="sm" variant="destructive" onClick={() => handleDeleteEvent(event.id)}>Delete</Button>
                    </>}
                  />
                ))}
              </div>
            )}
          </TabsContent>

          {/* ── Forwarded to Reviewer ── */}
          <TabsContent value="forwarded" className="space-y-4">
            <h2 className="text-xl font-semibold">Forwarded to Reviewer</h2>
            <p className="text-sm text-muted-foreground">Events you approved and forwarded to the Reviewer.</p>
            {forwardedToReviewer.length === 0 ? emptyState('No events forwarded to reviewer yet.') : (
              <div className="space-y-3">
                {forwardedToReviewer.map(event => (
                  <EventRow key={event.id} event={event} onViewPoster={url => setPosterPreview(url)} />
                ))}
              </div>
            )}
          </TabsContent>

          {/* ── Rejected ── */}
          <TabsContent value="rejected" className="space-y-4">
            <h2 className="text-xl font-semibold">Rejected Events</h2>
            <p className="text-sm text-muted-foreground">Events rejected by Admin or Reviewer.</p>
            {rejectedEvents.length === 0 ? emptyState('No rejected events.') : (
              <div className="space-y-3">
                {rejectedEvents.map(event => (
                  <EventRow key={event.id} event={event} showComments onViewPoster={url => setPosterPreview(url)}
                    actions={<>
                      <Button size="sm" variant="destructive" onClick={() => handleDeleteEvent(event.id)}>Delete</Button>
                    </>}
                  />
                ))}
              </div>
            )}
          </TabsContent>

          {/* ── Analytics ── */}
          <TabsContent value="analytics" className="space-y-6">
            <h2 className="text-xl font-semibold">Analytics &amp; Insights</h2>
            <AnalyticsCharts events={events} />
          </TabsContent>

          {/* ── Roles ── */}
          <TabsContent value="roles" className="space-y-6">
            <h2 className="text-xl font-semibold">Role Management</h2>
            <RoleManager />
          </TabsContent>
        </Tabs>
      </main>

      {/* Create Event Dialog */}
      <Dialog open={showEventForm} onOpenChange={setShowEventForm}>
        <DialogContent className="max-w-2xl">
          <EventForm
            onSubmit={handleCreateEvent}
            onCancel={() => setShowEventForm(false)}
            userRole="admin"
          />
        </DialogContent>
      </Dialog>

      {/* Edit Event Dialog */}
      <Dialog open={!!editingEvent} onOpenChange={(open) => !open && setEditingEvent(null)}>
        <DialogContent className="max-w-2xl">
          <EventForm
            event={editingEvent}
            onSubmit={handleUpdateEvent}
            onCancel={() => setEditingEvent(null)}
            userRole="admin"
          />
        </DialogContent>
      </Dialog>

      {/* Reject Dialog */}
      <Dialog open={!!rejectTarget} onOpenChange={(open) => !open && setRejectTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Event</DialogTitle>
            <DialogDescription>
              Provide a reason for rejection. The organizer will see these comments.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 pt-2">
            <p className="font-medium">{rejectTarget?.title}</p>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">
                Admin Comments <span className="text-destructive">*</span>
              </label>
              <Textarea
                value={rejectComment}
                onChange={e => setRejectComment(e.target.value)}
                placeholder="Please describe what needs to be changed..."
                rows={4}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectTarget(null)}>Cancel</Button>
            <Button variant="destructive" onClick={handleConfirmReject}>Confirm Rejection</Button>
          </DialogFooter>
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
    </div>
  );
};

export default AdminDashboard;
