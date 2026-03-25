import { useState } from 'react';
import { CollegeEvent, getCategoryColor, AvailabilityStatus } from '@/lib/eventData';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Pencil, Trash2, ExternalLink, Star, Image as ImageIcon, Eye, Calendar, Clock, MapPin, User, Building, Users } from 'lucide-react';

interface EventsTableProps {
  events: CollegeEvent[];
  onEdit: (event: CollegeEvent) => void;
  onDelete: (id: string) => void;
  onView?: (event: CollegeEvent) => void;
  onStatusChange?: (eventId: string, status: AvailabilityStatus) => void;
  onSendForReview?: (eventId: string) => void;
  onAdminReview?: (event: CollegeEvent, action: 'approve' | 'reject') => void;
  userRole?: 'admin' | 'organizer';
}

const getAvailabilityBadge = (status: string) => {
  switch (status) {
    case 'Closed':
      return <Badge className="bg-destructive/10 text-destructive border-destructive/20 text-xs">{status}</Badge>;
    case 'Filling Fast':
      return <Badge className="bg-orange-500/10 text-orange-600 border-orange-500/20 text-xs">{status}</Badge>;
    default:
      return <Badge className="bg-green-500/10 text-green-600 border-green-500/20 text-xs">{status}</Badge>;
  }
};

const statusOptions: AvailabilityStatus[] = ['Available', 'Filling Fast', 'Closed'];

const getReviewStatusBadge = (status?: string) => {
  switch (status) {
    case 'Draft':
      return <Badge className="bg-gray-500/10 text-gray-600 border-gray-500/20 text-xs">Draft</Badge>;
    case 'Pending Admin Review':
      return <Badge className="bg-orange-500/10 text-orange-600 border-orange-500/20 text-xs">Pending Admin</Badge>;
    case 'Pending Reviewer Approval':
      return <Badge className="bg-blue-500/10 text-blue-600 border-blue-500/20 text-xs">Pending Reviewer</Badge>;
    case 'Rejected':
      return <Badge className="bg-red-500/10 text-red-600 border-red-500/20 text-xs">Rejected</Badge>;
    case 'Approved':
      return <Badge className="bg-green-500/10 text-green-600 border-green-500/20 text-xs">Approved</Badge>;
    default:
      return <Badge className="bg-green-500/10 text-green-600 border-green-500/20 text-xs">Approved</Badge>;
  }
};

const getPublishStatusBadge = (publishStatus?: string, reviewStatus?: string) => {
  if (publishStatus === 'Posted') {
    return <Badge className="bg-purple-500/10 text-purple-600 border-purple-500/20 text-xs">Posted</Badge>;
  }
  if (!publishStatus && reviewStatus === 'Approved') {
    // seed data backward compat
    return <Badge className="bg-purple-500/10 text-purple-600 border-purple-500/20 text-xs">Posted</Badge>;
  }
  return null;
};

const EventsTable = ({ events, onEdit, onDelete, onView, onStatusChange, onSendForReview, onAdminReview, userRole = 'organizer' }: EventsTableProps) => {
  const [selectedPoster, setSelectedPoster] = useState<string | null>(null);
  const [viewEvent, setViewEvent] = useState<CollegeEvent | null>(null);

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const handleView = (event: CollegeEvent) => {
    if (onView) {
      onView(event);
    } else {
      setViewEvent(event);
    }
  };

  if (events.length === 0) {
    return (
      <div className="text-center py-12 bg-muted/30 rounded-lg">
        <p className="text-muted-foreground">No events found. Create your first event!</p>
      </div>
    );
  }

  return (
    <>
      <div className="border rounded-lg overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead className="w-[280px]">Event</TableHead>
              <TableHead>Department</TableHead>
              <TableHead>Date &amp; Time</TableHead>
              <TableHead>Venue</TableHead>
              <TableHead className="text-center">Status</TableHead>
              <TableHead className="text-center">Review Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {events.map((event) => (
              <TableRow key={event.id}>
                <TableCell>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium line-clamp-1">{event.title}</span>
                      {event.isFeatured && (
                        <Star className="w-3.5 h-3.5 text-yellow-500 fill-yellow-500 flex-shrink-0" />
                      )}
                    </div>
                    <div className="flex gap-1.5 flex-wrap">
                      <Badge variant="secondary" className={`${getCategoryColor(event.category)} text-xs`}>
                        {event.category}
                      </Badge>
                      <Badge variant="outline" className="text-xs">
                        {event.mode}
                      </Badge>
                      {getPublishStatusBadge(event.publishStatus, event.reviewStatus)}
                    </div>
                  </div>
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {event.department}
                </TableCell>
                <TableCell>
                  <div className="text-sm">
                    <div className="font-medium">{formatDate(event.date)}</div>
                    <div className="text-muted-foreground">{event.time}</div>
                  </div>
                </TableCell>
                <TableCell className="text-sm text-muted-foreground max-w-[150px] truncate">
                  {event.venue}
                </TableCell>
                <TableCell className="text-center">
                  {onStatusChange ? (
                    <Select
                      value={event.availabilityStatus || 'Available'}
                      onValueChange={(value) => onStatusChange(event.id, value as AvailabilityStatus)}
                    >
                      <SelectTrigger className="w-[130px] h-8 text-xs mx-auto">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {statusOptions.map((status) => (
                          <SelectItem key={status} value={status} className="text-xs">
                            {status}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    getAvailabilityBadge(event.availabilityStatus || 'Available')
                  )}
                </TableCell>
                <TableCell className="text-center">
                  <div className="flex flex-col items-center gap-1">
                    {getReviewStatusBadge(event.reviewStatus)}
                    {event.reviewStatus === 'Rejected' && (event.reviewerComments || event.adminComments) && (
                      <span className="text-[10px] text-destructive max-w-[120px] truncate" title={event.adminComments || event.reviewerComments}>
                        See comments
                      </span>
                    )}
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex items-center justify-end gap-1">
                    {/* Send for Review – organizer only */}
                    {userRole === 'organizer' && (event.reviewStatus === 'Draft' || event.reviewStatus === 'Rejected') && onSendForReview && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 px-2 text-xs mr-2 border-primary text-primary"
                        onClick={() => onSendForReview(event.id)}
                      >
                        Send for Review
                      </Button>
                    )}
                    {/* Admin review actions */}
                    {userRole === 'admin' && event.reviewStatus === 'Pending Admin Review' && onAdminReview && (
                      <>
                        <Button
                          variant="default"
                          size="sm"
                          className="h-8 px-2 text-xs mr-1 bg-green-600 hover:bg-green-700"
                          onClick={() => onAdminReview(event, 'approve')}
                        >
                          Approve
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          className="h-8 px-2 text-xs mr-2"
                          onClick={() => onAdminReview(event, 'reject')}
                        >
                          Reject
                        </Button>
                      </>
                    )}
                    {/* View icon */}
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      title="View Details"
                      onClick={() => handleView(event)}
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                    {/* Google Form link */}
                    {event.googleFormLink && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        title="Google Form"
                        onClick={() => window.open(event.googleFormLink, '_blank')}
                      >
                        <ExternalLink className="h-4 w-4" />
                      </Button>
                    )}
                    {/* Poster preview */}
                    {event.posterUrl && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        title="View Poster"
                        onClick={() => setSelectedPoster(event.posterUrl!)}
                      >
                        <ImageIcon className="h-4 w-4" />
                      </Button>
                    )}
                    {/* Edit */}
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      title="Edit Event"
                      onClick={() => onEdit(event)}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    {/* Delete */}
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive hover:text-destructive"
                          title="Delete Event"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete Event</AlertDialogTitle>
                          <AlertDialogDescription>
                            Are you sure you want to delete "{event.title}"? This action cannot be undone and will remove the event from all dashboards and public listings.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => onDelete(event.id)}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                          >
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Poster Preview Dialog */}
      <Dialog open={!!selectedPoster} onOpenChange={(open) => !open && setSelectedPoster(null)}>
        <DialogContent className="max-w-3xl flex justify-center bg-transparent border-none shadow-none">
          {selectedPoster && (
            <img src={selectedPoster} alt="Event Poster" className="max-h-[80vh] object-contain rounded-lg shadow-xl bg-background" />
          )}
        </DialogContent>
      </Dialog>

      {/* View Event Details Dialog (used when no external onView handler) */}
      <Dialog open={!!viewEvent} onOpenChange={(open) => !open && setViewEvent(null)}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl pr-6">{viewEvent?.title}</DialogTitle>
          </DialogHeader>
          {viewEvent && (
            <div className="space-y-4">
              {/* Status badges */}
              <div className="flex flex-wrap gap-2">
                {getReviewStatusBadge(viewEvent.reviewStatus)}
                {getPublishStatusBadge(viewEvent.publishStatus, viewEvent.reviewStatus)}
                <Badge variant="secondary" className="text-xs capitalize">{viewEvent.category}</Badge>
                <Badge variant="outline" className="text-xs capitalize">{viewEvent.mode}</Badge>
              </div>

              {/* Poster */}
              {viewEvent.posterUrl && (
                <div className="w-full max-h-[240px] overflow-hidden rounded-md bg-muted flex justify-center">
                  <img src={viewEvent.posterUrl} alt="Event Poster" className="object-contain max-h-[240px]" />
                </div>
              )}

              {/* Description */}
              <p className="text-sm text-muted-foreground">{viewEvent.description}</p>

              {/* Details */}
              <div className="space-y-2.5 text-sm border rounded-lg p-3 bg-muted/30">
                <div className="flex items-center gap-3">
                  <Calendar className="w-4 h-4 text-primary shrink-0" />
                  <span>{formatDate(viewEvent.date)}</span>
                </div>
                <div className="flex items-center gap-3">
                  <Clock className="w-4 h-4 text-primary shrink-0" />
                  <span>{viewEvent.time}</span>
                </div>
                <div className="flex items-center gap-3">
                  <MapPin className="w-4 h-4 text-primary shrink-0" />
                  <span>{viewEvent.venue}</span>
                </div>
                <div className="flex items-center gap-3">
                  <User className="w-4 h-4 text-primary shrink-0" />
                  <span>Organized by {viewEvent.organizer}</span>
                </div>
                <div className="flex items-center gap-3">
                  <Building className="w-4 h-4 text-primary shrink-0" />
                  <span>{viewEvent.department}</span>
                </div>
                <div className="flex items-center gap-3">
                  <Users className="w-4 h-4 text-primary shrink-0" />
                  <span>
                    {viewEvent.attendees} registered
                    {viewEvent.maxCapacity && ` / ${viewEvent.maxCapacity} spots`}
                  </span>
                </div>
              </div>

              {/* Workflow comments */}
              {viewEvent.adminComments && (
                <div className="rounded-lg border border-orange-200 dark:border-orange-800 bg-orange-50 dark:bg-orange-950/20 p-3">
                  <p className="text-xs font-semibold text-orange-700 dark:text-orange-400 mb-1">Admin Comments</p>
                  <p className="text-sm">{viewEvent.adminComments}</p>
                </div>
              )}
              {viewEvent.reviewerComments && (
                <div className="rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/20 p-3">
                  <p className="text-xs font-semibold text-red-700 dark:text-red-400 mb-1">Reviewer Comments</p>
                  <p className="text-sm">{viewEvent.reviewerComments}</p>
                </div>
              )}

              {/* Dates */}
              <div className="text-xs text-muted-foreground space-y-1 border-t pt-3">
                {viewEvent.submittedDate && (
                  <p>Submitted: {new Date(viewEvent.submittedDate).toLocaleString()}</p>
                )}
                {viewEvent.approvedDate && (
                  <p>Approved: {new Date(viewEvent.approvedDate).toLocaleString()}</p>
                )}
                {viewEvent.postedDate && (
                  <p>Posted: {new Date(viewEvent.postedDate).toLocaleString()}</p>
                )}
                <p>Last updated: {new Date(viewEvent.lastUpdatedAt).toLocaleString()}</p>
                <p>Created by: {viewEvent.createdBy}</p>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
};

export default EventsTable;
