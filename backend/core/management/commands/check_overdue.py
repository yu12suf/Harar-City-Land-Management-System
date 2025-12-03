from django.core.management.base import BaseCommand
from django.utils import timezone
from datetime import timedelta
from core.models import Record, Notification
from django.contrib.auth import get_user_model

class Command(BaseCommand):
    help = 'Check for overdue files and create notifications'

    def handle(self, *args, **options):
        User = get_user_model()
        
        # Find overdue records (more than 48 hours since dispatch)
        overdue_cutoff = timezone.now() - timedelta(hours=48)
        overdue_records = Record.objects.filter(
            status__in=['DISPATCHED', 'WITH_EDITOR'],
            dispatched_at__lt=overdue_cutoff
        )
        
        if not overdue_records.exists():
            self.stdout.write(
                self.style.SUCCESS('No overdue files found.')
            )
            return
        
        # Get admin users for notifications
        admin_users = User.objects.filter(is_staff=True)
        
        overdue_count = 0
        for record in overdue_records:
            # Calculate hours overdue
            hours_overdue = int((timezone.now() - record.dispatched_at).total_seconds() / 3600)
            
            # Create notification for the assigned editor
            if record.current_editor:
                Notification.objects.create(
                    recipient=record.current_editor,
                    notification_type='file_overdue',
                    title=f'Overdue File Alert: {record.UPIN}',
                    message=f'File {record.UPIN} is {hours_overdue} hours overdue. Please complete your review.',
                    record=record
                )
            
            # Create notifications for all admin users
            for admin in admin_users:
                if admin != record.current_editor:  # Don't duplicate notification
                    Notification.objects.create(
                        recipient=admin,
                        notification_type='file_overdue',
                        title=f'Overdue File Alert: {record.UPIN}',
                        message=f'File {record.UPIN} assigned to {record.current_editor.get_full_name() if record.current_editor else "Unknown"} is {hours_overdue} hours overdue.',
                        record=record
                    )
            
            overdue_count += 1
        
        self.stdout.write(
            self.style.SUCCESS(
                f'Successfully processed {overdue_count} overdue files and created notifications.'
            )
        ) 