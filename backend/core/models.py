from django.db import models
from django.contrib.auth import get_user_model

class Department(models.Model):
    """
    Department model for organizing users and file routing
    """
    name = models.CharField(max_length=255, unique=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        ordering = ['name']
    
    def __str__(self):
        return self.name

class DepartmentMembership(models.Model):
    """
    Links users to departments for file routing and permissions
    """
    user = models.ForeignKey(get_user_model(), on_delete=models.CASCADE, related_name='department_memberships')
    department = models.ForeignKey(Department, on_delete=models.CASCADE, related_name='memberships')
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        unique_together = ['user', 'department']
        ordering = ['department__name', 'user__username']
    
    def __str__(self):
        return f"{self.user.username} - {self.department.name}"

class Record(models.Model):
    STATUS_CHOICES = [
        ('IN_FILE_ROOM', 'In File Room'),
        ('DISPATCHED', 'Dispatched'),
        ('WITH_EDITOR', 'With Editor'),
        ('PENDING_RETURN', 'Pending Return'),
        ('REJECTED', 'Rejected'),
        ('ARCHIVED', 'Archived'),
        ('DISABLED', 'Disabled'),
        ('SCHEDULED_FOR_DELETION', 'Scheduled for Deletion'),
    ]
    
    # File Lifecycle Management Fields
    is_active = models.BooleanField(default=True, help_text="Whether this file is active in the system")
    is_archived = models.BooleanField(default=False, help_text="Whether this file has been archived")
    is_disabled = models.BooleanField(default=False, help_text="Whether this file has been disabled by admin")
    archived_at = models.DateTimeField(null=True, blank=True, help_text="When the file was archived")
    disabled_at = models.DateTimeField(null=True, blank=True, help_text="When the file was disabled")
    disabled_by = models.ForeignKey(get_user_model(), on_delete=models.SET_NULL, null=True, blank=True, related_name='disabled_records', help_text="Admin who disabled this file")
    disabled_reason = models.TextField(blank=True, help_text="Reason for disabling the file")
    scheduled_deletion_date = models.DateTimeField(null=True, blank=True, help_text="When this file is scheduled for permanent deletion")
    deletion_reason = models.TextField(blank=True, help_text="Reason for scheduling deletion")
    last_accessed_at = models.DateTimeField(null=True, blank=True, help_text="Last time this file was accessed")
    retention_period_days = models.IntegerField(default=2555, help_text="Retention period in days (default 7 years)")
    
    UPIN = models.CharField(max_length=255, db_index=True)
    PropertyOwnerName = models.CharField(max_length=255, blank=True, null=True)
    ServiceOfEstate = models.CharField(max_length=255, blank=True, null=True)
    placeLevel = models.CharField(max_length=255, blank=True, null=True)
    possessionStatus = models.CharField(max_length=255, blank=True, null=True)
    kebele = models.CharField(max_length=255, blank=True, null=True)
    proofOfPossession = models.CharField(max_length=255, blank=True, null=True)
    DebtRestriction = models.CharField(max_length=255, blank=True, null=True)
    FolderNumber = models.CharField(max_length=255, blank=True, null=True)
    Row = models.CharField(max_length=255, blank=True, null=True)
    ShelfNumber = models.CharField(max_length=255, blank=True, null=True)
    sortingNumber = models.CharField(max_length=255, blank=True, null=True)
    ExistingArchiveCode = models.CharField(max_length=255, unique=True, db_index=True)
    PhoneNumber = models.CharField(max_length=255, blank=True, null=True)
    NationalId = models.CharField(max_length=255, blank=True, null=True)
    spaceSize = models.CharField(max_length=255, blank=True, null=True)
    InvoiceNumber = models.CharField(max_length=255, blank=True, null=True)
    FirstAmount = models.CharField(max_length=255, blank=True, null=True)
    InvoiceNumber2 = models.CharField(max_length=255, blank=True, null=True)
    SecondAmount = models.CharField(max_length=255, blank=True, null=True)
    filePath = models.CharField(max_length=255, blank=True, null=True)
    InvoiceNumber3 = models.CharField(max_length=255, blank=True, null=True)
    ThirdAmount = models.CharField(max_length=255, blank=True, null=True)

    # Optional numeric and date fields (already optional)
    LastTaxPaymtDate = models.CharField(max_length=255, blank=True, null=True)  # Changed from DateField to CharField
    unpaidTaxDebt = models.CharField(max_length=255, blank=True, null=True)  # Changed from DecimalField to CharField
    lastDatePayPropTax = models.CharField(max_length=255, blank=True, null=True)  # Changed from DateField to CharField
    unpaidPropTaxDebt = models.CharField(max_length=255, blank=True, null=True)  # Changed from DecimalField to CharField
    EndLeasePayPeriod = models.CharField(max_length=255, blank=True, null=True)  # Changed from DateField to CharField
    unpaidLeaseDebt = models.CharField(max_length=255, blank=True, null=True)  # Changed from DecimalField to CharField
    NumberOfPages = models.CharField(max_length=255, blank=True, null=True)  # Changed from IntegerField to CharField

    # File routing and status fields
    status = models.CharField(max_length=25, choices=STATUS_CHOICES, default='IN_FILE_ROOM')
    current_department = models.ForeignKey(Department, on_delete=models.SET_NULL, null=True, blank=True, related_name='current_records')
    current_editor = models.ForeignKey(get_user_model(), on_delete=models.SET_NULL, null=True, blank=True, related_name='assigned_records')
    dispatched_at = models.DateTimeField(null=True, blank=True)
    accepted_at = models.DateTimeField(null=True, blank=True)
    returned_at = models.DateTimeField(null=True, blank=True)

    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.UPIN} - {self.PropertyOwnerName}"

    @property
    def is_overdue(self):
        """Check if file is overdue (more than 48 hours since dispatch)"""
        if self.status in ['DISPATCHED', 'WITH_EDITOR'] and self.dispatched_at:
            from django.utils import timezone
            from datetime import timedelta
            return timezone.now() - self.dispatched_at > timedelta(hours=48)
        return False

    @property
    def overdue_hours(self):
        """Return number of hours overdue"""
        if self.is_overdue and self.dispatched_at:
            from django.utils import timezone
            delta = timezone.now() - self.dispatched_at
            return int(delta.total_seconds() / 3600)
        return 0

    def disable_file(self, user, reason=""):
        """Disable a file (admin action)"""
        from django.utils import timezone
        self.is_disabled = True
        self.disabled_at = timezone.now()
        self.disabled_by = user
        self.disabled_reason = reason
    @property
    def is_dead_file(self):
        """Check if this is a dead file (disabled, archived, or scheduled for deletion)"""
        return self.is_disabled or self.is_archived or self.status == 'SCHEDULED_FOR_DELETION'

    @property
    def days_until_deletion(self):
        """Calculate days until scheduled deletion"""
        if self.scheduled_deletion_date:
            from django.utils import timezone
            delta = self.scheduled_deletion_date - timezone.now()
            return max(0, delta.days)
        return None

    def disable_file(self, user, reason=""):
        """Disable a file (admin action)"""
        from django.utils import timezone
        self.is_disabled = True
        self.disabled_at = timezone.now()
        self.disabled_by = user
        self.disabled_reason = reason
        self.save()
        self.is_active = False
        self.save()

    def enable_file(self):
        """Re-enable a disabled file"""
        self.is_disabled = False
        self.disabled_at = None
        self.disabled_by = None
        self.disabled_reason = ""
        self.is_active = True
        self.save()

    def archive_file(self, user, reason=""):
        """Archive a file"""
        from django.utils import timezone
        self.is_archived = True
        self.archived_at = timezone.now()
        self.status = 'ARCHIVED'
        self.is_active = False
        self.save()

    def schedule_for_deletion(self, user, deletion_date, reason=""):
        """Schedule a file for deletion"""
        self.status = 'SCHEDULED_FOR_DELETION'
        self.scheduled_deletion_date = deletion_date
        self.deletion_reason = reason
        self.is_active = False
        self.save()

    def update_last_accessed(self):
        """Update the last accessed timestamp"""
        from django.utils import timezone
        self.last_accessed_at = timezone.now()
        self.save(update_fields=['last_accessed_at'])

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['is_active', 'is_disabled', 'is_archived']),
            models.Index(fields=['scheduled_deletion_date']),
            models.Index(fields=['last_accessed_at']),
        ]

class RecordFile(models.Model):
    record = models.ForeignKey(Record, related_name='files', on_delete=models.CASCADE)
    uploaded_file = models.FileField(upload_to='uploads/')
    uploaded_at = models.DateTimeField(auto_now_add=True)
    display_name = models.CharField(max_length=255, blank=True)
    category = models.CharField(max_length=32, blank=True)
    type = models.CharField(max_length=255, blank=True)

    def __str__(self):
        return f"{self.display_name} ({self.record.UPIN})"

class AuditLog(models.Model):
    ACTION_CHOICES = [
        ("LOGIN", "Login"),
        ("LOGOUT", "Logout"),
        ("RECORD_CREATED", "Record Created"),
        ("RECORD_UPDATED", "Record Updated"),
        ("RECORD_DELETED", "Record Deleted"),
        ("RECORD_SEARCHED", "Record Searched"),
        ("RECORD_LIST_VIEW", "Record List Viewed"),
        ("FILE_CREATED", "File Created"),
        ("FILE_UPDATED", "File Updated"),
        ("FILE_DELETED", "File Deleted"),
        ("FILE_UPLOADED_SINGLE", "Single File Uploaded"),
        ("FILE_UPLOADED", "Files Uploaded"),
        ("FILE_REPLACED", "File Replaced"),
        ("FILE_VIEWED", "Files Viewed"),
        ("CHECKED_OUT", "Record Checked Out"),
        ("RETURNED", "Record Returned"),
        # Profile-related actions
        ("PROFILE_UPDATED", "Profile Updated"),
        ("PROFILE_PICTURE_UPDATED", "Profile Picture Updated"),
        ("PROFILE_PICTURE_REMOVED", "Profile Picture Removed"),
        # File routing actions
        ("DISPATCHED", "File Dispatched"),
        ("ACCEPTED", "File Accepted"),
        ("REASSIGNED", "File Reassigned"),
        ("RETURNED", "File Returned"),
        ("CONFIRMED_ARRIVAL", "File Arrival Confirmed"),
        # Dead file management actions
        ("FILE_DISABLED", "File Disabled"),
        ("FILE_ENABLED", "File Enabled"),
        ("FILE_ARCHIVED", "File Archived"),
        ("FILE_SCHEDULED_FOR_DELETION", "File Scheduled for Deletion"),
        ("FILE_DELETION_CANCELLED", "File Deletion Cancelled"),
        ("FILE_PERMANENTLY_DELETED", "File Permanently Deleted"),
    ]
    user = models.CharField(max_length=255, blank=True, null=True)
    action = models.CharField(max_length=32, choices=ACTION_CHOICES)
    details = models.TextField(blank=True)
    ip_address = models.GenericIPAddressField(blank=True, null=True)
    timestamp = models.DateTimeField(auto_now_add=True)
    role = models.CharField(max_length=64, blank=True, null=True)

    def __str__(self):
        return f"{self.timestamp} - {self.user} - {self.action}"

class RecordHolder(models.Model):
    record = models.ForeignKey(Record, on_delete=models.CASCADE, related_name='holders')
    user = models.ForeignKey(get_user_model(), on_delete=models.SET_NULL, null=True)
    department = models.CharField(max_length=255, blank=True)
    checked_out_at = models.DateTimeField(auto_now_add=True)
    checked_in_at = models.DateTimeField(null=True, blank=True)
    reason = models.TextField(blank=True)
    status = models.CharField(max_length=32, choices=[('checked_out', 'Checked Out'), ('returned', 'Returned')], default='checked_out')

    def __str__(self):
        return f"{self.record.UPIN} - {self.user} - {self.status}"

class Notification(models.Model):
    NOTIFICATION_TYPES = [
        ('file_checkout', 'File Checked Out'),
        ('file_return', 'File Returned'),
        ('file_overdue', 'File Overdue'),
        ('system', 'System Notification'),
    ]
    
    recipient = models.ForeignKey(get_user_model(), on_delete=models.CASCADE, related_name='notifications')
    sender = models.ForeignKey(get_user_model(), on_delete=models.SET_NULL, null=True, blank=True, related_name='sent_notifications')
    notification_type = models.CharField(max_length=32, choices=NOTIFICATION_TYPES)
    title = models.CharField(max_length=255)
    message = models.TextField()
    record = models.ForeignKey(Record, on_delete=models.CASCADE, null=True, blank=True)
    read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        ordering = ['-created_at']
    
    def __str__(self):
        return f"{self.recipient.username} - {self.title}"

class DisableRequest(models.Model):
    """
    Model for tracking file disable requests from editors
    """
    STATUS_CHOICES = [
        ('PENDING', 'Pending'),
        ('APPROVED', 'Approved'),
        ('REJECTED', 'Rejected'),
    ]
    
    record = models.ForeignKey(Record, on_delete=models.CASCADE, related_name='disable_requests')
    requested_by = models.ForeignKey(get_user_model(), on_delete=models.CASCADE, related_name='disable_requests_made')
    reviewed_by = models.ForeignKey(get_user_model(), on_delete=models.SET_NULL, null=True, blank=True, related_name='disable_requests_reviewed')
    reason = models.TextField(help_text='Reason provided by editor for disabling the file')
    admin_notes = models.TextField(blank=True, help_text='Notes from admin when approving/rejecting')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='PENDING')
    requested_at = models.DateTimeField(auto_now_add=True)
    reviewed_at = models.DateTimeField(null=True, blank=True)
    
    class Meta:
        ordering = ['-requested_at']
        indexes = [
            models.Index(fields=['status', 'requested_at']),
            models.Index(fields=['record', 'status']),
        ]
    
    def __str__(self):
        return f"{self.record.UPIN} - {self.status} by {self.requested_by.username}"