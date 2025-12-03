from django.contrib import admin
from .models import Record, RecordFile, AuditLog, RecordHolder, Notification

@admin.register(Record)
class RecordAdmin(admin.ModelAdmin):
    list_display = ('UPIN', 'PropertyOwnerName', 'ServiceOfEstate', 'kebele', 'created_at')
    list_filter = ('ServiceOfEstate', 'kebele', 'possessionStatus', 'created_at')
    search_fields = ('UPIN', 'PropertyOwnerName', 'ExistingArchiveCode')
    readonly_fields = ('created_at', 'updated_at')
    ordering = ('-created_at',)

@admin.register(RecordFile)
class RecordFileAdmin(admin.ModelAdmin):
    list_display = ('display_name', 'record', 'category', 'type', 'uploaded_at')
    list_filter = ('category', 'type', 'uploaded_at')
    search_fields = ('display_name', 'record__UPIN')
    readonly_fields = ('uploaded_at',)

@admin.register(AuditLog)
class AuditLogAdmin(admin.ModelAdmin):
    list_display = ('user', 'action', 'role', 'timestamp', 'ip_address')
    list_filter = ('action', 'role', 'timestamp')
    search_fields = ('user', 'details', 'ip_address')
    readonly_fields = ('timestamp',)
    ordering = ('-timestamp',)

@admin.register(RecordHolder)
class RecordHolderAdmin(admin.ModelAdmin):
    list_display = ('record', 'user', 'department', 'status', 'checked_out_at', 'checked_in_at')
    list_filter = ('status', 'department', 'checked_out_at')
    search_fields = ('record__UPIN', 'user__username', 'user__first_name', 'user__last_name')
    readonly_fields = ('checked_out_at', 'checked_in_at')
    ordering = ('-checked_out_at',)

@admin.register(Notification)
class NotificationAdmin(admin.ModelAdmin):
    list_display = ('recipient', 'notification_type', 'title', 'read', 'created_at')
    list_filter = ('notification_type', 'read', 'created_at')
    search_fields = ('recipient__username', 'title', 'message')
    readonly_fields = ('created_at',)
    ordering = ('-created_at',)
