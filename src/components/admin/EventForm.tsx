import { useState, useEffect } from 'react';
import { CollegeEvent, EventCategory, EventMode, AvailabilityStatus, categories } from '@/lib/eventData';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { X } from 'lucide-react';
import { toast } from 'sonner';

interface EventFormProps {
  event?: CollegeEvent | null;
  onSubmit: (data: Omit<CollegeEvent, 'id'>, submitMode?: 'draft' | 'review' | 'save') => void;
  onCancel: () => void;
  userRole?: 'admin' | 'organizer';
}

const modes: { value: EventMode; label: string }[] = [
  { value: 'offline', label: 'In-Person' },
  { value: 'online', label: 'Online' },
  { value: 'hybrid', label: 'Hybrid' },
];

const availabilityOptions: AvailabilityStatus[] = ['Available', 'Filling Fast', 'Closed'];

const DEPARTMENT_OPTIONS = [
  'All',
  'Department of Psychology',
  'Department of Media Studies',
  'Department of English',
  'Department of Social Sciences and Languages',
  'Department of Social Work',
  'Department of Management',
  'Department of Professional Management Studies',
  'Department of Commerce',
  'Department of Professional Accounting & Finance',
  'Department of Economics',
  'Department of Computer Science (UG)',
  'Department of Computer Science (PG)',
  'Department of Physical Sciences',
  'Department of Life Sciences',
  'Department of Forensic Science',
  'Department of Law (School of Law)',
];

const EventForm = ({ event, onSubmit, onCancel, userRole = 'admin' }: EventFormProps) => {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    date: '',
    time: '',
    venue: '',
    category: 'workshop' as EventCategory,
    mode: 'offline' as EventMode,
    organizer: '',
    department: '',
    googleFormLink: '',
    posterUrl: '',
    attendees: 0,
    maxCapacity: 100,
    isFeatured: false,
    eligibleDepartments: ['All'] as string[],
    availabilityStatus: 'Available' as AvailabilityStatus,
  });

  useEffect(() => {
    if (event) {
      setFormData({
        title: event.title,
        description: event.description,
        date: event.date,
        time: event.time,
        venue: event.venue,
        category: event.category,
        mode: event.mode,
        organizer: event.organizer,
        department: event.department,
        googleFormLink: event.googleFormLink || '',
        posterUrl: event.posterUrl || '',
        attendees: event.attendees,
        maxCapacity: event.maxCapacity || 100,
        isFeatured: event.isFeatured || false,
        eligibleDepartments: event.eligibleDepartments || ['All'],
        availabilityStatus: event.availabilityStatus || 'Available',
      });
    }
  }, [event]);

  const buildPayload = (): Omit<CollegeEvent, 'id'> => ({
    ...formData,
    googleFormLink: formData.googleFormLink,
    posterUrl: formData.posterUrl || undefined,
    maxCapacity: formData.maxCapacity || undefined,
    createdBy: event?.createdBy || '',
    lastUpdatedBy: '',
    lastUpdatedAt: new Date().toISOString(),
    // Preserve existing workflow fields
    reviewStatus: event?.reviewStatus,
    publishStatus: event?.publishStatus,
    adminComments: event?.adminComments,
    reviewerComments: event?.reviewerComments,
    submittedDate: event?.submittedDate,
    approvedDate: event?.approvedDate,
    postedDate: event?.postedDate,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(buildPayload(), 'save');
  };

  const handleSaveAsDraft = () => {
    onSubmit(buildPayload(), 'draft');
  };

  const handleSendForReview = () => {
    const payload = buildPayload();
    if (!payload.title || !payload.description || !payload.date || !payload.time || !payload.venue || !payload.organizer || !payload.department) {
      toast.error('Please fill in all required fields before sending for review.');
      return;
    }
    onSubmit(payload, 'review');
  };

  const toggleDepartment = (dept: string) => {
    if (dept === 'All') {
      setFormData({ ...formData, eligibleDepartments: ['All'] });
      return;
    }
    
    let current = formData.eligibleDepartments.filter(d => d !== 'All');
    if (current.includes(dept)) {
      current = current.filter(d => d !== dept);
      if (current.length === 0) current = ['All'];
    } else {
      current.push(dept);
    }
    setFormData({ ...formData, eligibleDepartments: current });
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validTypes = ['image/jpeg', 'image/png', 'image/jpg'];
    if (!validTypes.includes(file.type)) {
      toast.error('Only JPG, JPEG, and PNG formats are allowed.');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('File size must be less than 5MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setFormData({ ...formData, posterUrl: reader.result as string });
      toast.success('Poster uploaded successfully!');
    };
    reader.onerror = () => {
      toast.error('Failed to upload image.');
    };
    reader.readAsDataURL(file);
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>{event ? 'Edit Event' : 'Create New Event'}</DialogTitle>
        <DialogDescription>
          {event ? 'Update the event details below.' : 'Fill in the details to create a new event.'}
        </DialogDescription>
      </DialogHeader>

      <form onSubmit={handleSubmit} className="space-y-4 mt-4 max-h-[60vh] overflow-y-auto pr-2">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="title">Event Title *</Label>
            <Input
              id="title"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="AI & Machine Learning Workshop"
              required
            />
          </div>

          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="description">Description *</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Detailed description of the event..."
              rows={3}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="department">Department *</Label>
            <Input
              id="department"
              value={formData.department}
              onChange={(e) => setFormData({ ...formData, department: e.target.value })}
              placeholder="Computer Science"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="organizer">Organizer *</Label>
            <Input
              id="organizer"
              value={formData.organizer}
              onChange={(e) => setFormData({ ...formData, organizer: e.target.value })}
              placeholder="Tech Club"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="date">Date *</Label>
            <Input
              id="date"
              type="date"
              value={formData.date}
              onChange={(e) => setFormData({ ...formData, date: e.target.value })}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="time">Time *</Label>
            <Input
              id="time"
              value={formData.time}
              onChange={(e) => setFormData({ ...formData, time: e.target.value })}
              placeholder="10:00 AM"
              required
            />
          </div>

          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="venue">Venue *</Label>
            <Input
              id="venue"
              value={formData.venue}
              onChange={(e) => setFormData({ ...formData, venue: e.target.value })}
              placeholder="Computer Science Lab 301"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="category">Category *</Label>
            <Select
              value={formData.category}
              onValueChange={(value) => setFormData({ ...formData, category: value as EventCategory })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {categories.map((cat) => (
                  <SelectItem key={cat.value} value={cat.value}>
                    {cat.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="mode">Mode *</Label>
            <Select
              value={formData.mode}
              onValueChange={(value) => setFormData({ ...formData, mode: value as EventMode })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {modes.map((mode) => (
                  <SelectItem key={mode.value} value={mode.value}>
                    {mode.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="availabilityStatus">Availability Status *</Label>
            <Select
              value={formData.availabilityStatus}
              onValueChange={(value) => setFormData({ ...formData, availabilityStatus: value as AvailabilityStatus })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {availabilityOptions.map((status) => (
                  <SelectItem key={status} value={status}>
                    {status}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="attendees">Current Attendees</Label>
            <Input
              id="attendees"
              type="number"
              min={0}
              value={formData.attendees}
              onChange={(e) => setFormData({ ...formData, attendees: parseInt(e.target.value) || 0 })}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="maxCapacity">Max Capacity</Label>
            <Input
              id="maxCapacity"
              type="number"
              min={1}
              value={formData.maxCapacity}
              onChange={(e) => setFormData({ ...formData, maxCapacity: parseInt(e.target.value) || 100 })}
            />
          </div>

          {/* Eligible Departments */}
          <div className="space-y-2 md:col-span-2">
            <Label>Eligible Departments</Label>
            <div className="flex flex-wrap gap-2">
              {DEPARTMENT_OPTIONS.map((dept) => {
                const isSelected = formData.eligibleDepartments.includes(dept);
                return (
                  <Badge
                    key={dept}
                    variant={isSelected ? 'default' : 'outline'}
                    className="cursor-pointer transition-all hover:scale-105"
                    onClick={() => toggleDepartment(dept)}
                  >
                    {dept}
                    {isSelected && dept !== 'All' && <X className="w-3 h-3 ml-1" />}
                  </Badge>
                );
              })}
            </div>
            <p className="text-xs text-muted-foreground">
              Select "All" to make visible to all departments, or pick specific ones.
            </p>
          </div>

          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="googleFormLink">Google Form Registration Link *</Label>
            <Input
              id="googleFormLink"
              type="url"
              value={formData.googleFormLink}
              onChange={(e) => setFormData({ ...formData, googleFormLink: e.target.value })}
              placeholder="https://forms.google.com/..."
              required
            />
            <p className="text-xs text-muted-foreground">
              All event registrations are handled via Google Forms. This field is required.
            </p>
          </div>

          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="posterUpload">Event Poster</Label>
            <Input
              id="posterUpload"
              type="file"
              accept=".jpg,.jpeg,.png"
              onChange={handleImageUpload}
              className="cursor-pointer"
            />
            {formData.posterUrl && (
              <p className="text-xs text-green-600 font-medium">Poster loaded.</p>
            )}
            <p className="text-xs text-muted-foreground">
              Max file size is 5MB. Acceptable formats: JPG, JPEG, PNG.
            </p>
          </div>

          <div className="flex items-center gap-3 md:col-span-2">
            <Switch
              id="isFeatured"
              checked={formData.isFeatured}
              onCheckedChange={(checked) => setFormData({ ...formData, isFeatured: checked })}
            />
            <Label htmlFor="isFeatured" className="cursor-pointer">
              Featured Event
            </Label>
          </div>
        </div>

        {/* Comments display for rejected events (read-only) */}
        {event && (event.adminComments || event.reviewerComments) && (
          <div className="space-y-3 p-3 bg-destructive/5 border border-destructive/20 rounded-lg">
            <p className="text-sm font-semibold text-destructive">Review Feedback</p>
            {event.adminComments && (
              <div>
                <p className="text-xs font-medium text-muted-foreground mb-1">Admin Comments:</p>
                <p className="text-sm bg-background p-2 rounded border">{event.adminComments}</p>
              </div>
            )}
            {event.reviewerComments && (
              <div>
                <p className="text-xs font-medium text-muted-foreground mb-1">Reviewer Comments:</p>
                <p className="text-sm bg-background p-2 rounded border">{event.reviewerComments}</p>
              </div>
            )}
          </div>
        )}

        <div className="flex gap-3 pt-4 border-t">
          {userRole === 'organizer' ? (
            <>
              <Button type="button" variant="outline" className="flex-1" onClick={handleSaveAsDraft}>
                Save as Draft
              </Button>
              <Button type="button" className="flex-1" onClick={handleSendForReview}>
                Send for Review
              </Button>
              <Button type="button" variant="ghost" onClick={onCancel}>
                Cancel
              </Button>
            </>
          ) : (
            <>
              <Button type="submit" className="flex-1">
                {event ? 'Update Event' : 'Create Event'}
              </Button>
              <Button type="button" variant="outline" onClick={onCancel}>
                Cancel
              </Button>
            </>
          )}
        </div>
      </form>
    </>
  );
};

export default EventForm;
