# urls.py
from django.urls import path
from . import views
from .views import (
    # RecordListCreateView, # REMOVE THIS LINE
    RecordSearchView, # This is the one we will modify to handle generic search
    RecordDetailView,
    RecordUpdateByUPIN,
    RecentRecordsView,
    ProofOfPossessionStats,
    ServiceOfEstateStats,
    RecordUpdateView,
    ReplaceFileView,
    DeleteFileView,
    UploadFileView, # Keeping this here as EditFile.js POSTs to it
    search_records_by_service,
    search_records_by_kebele,
    search_records_by_proof,
    search_records_by_possession,
    annual_income_by_month
)
from .views import  upload_files, check_upin
from .views import AuditLogListView
from .views import dashboard_metrics

from rest_framework.routers import DefaultRouter
from .views import (
    RecordViewSet, upload_record_files, RecordFileViewSet, AuditLogViewSet, 
    get_users, secure_file_access, DepartmentViewSet, DispatchFileView, 
    AcceptFileView, RejectFileView, ReturnFileView, ConfirmArrivalView,
    DailyEditCountView, OverdueFilesView, file_room_departments,
    workflow_history, user_workflow_history, file_workflow_history
)
from .views import record_holders, record_checkout, record_return
from .views import record_holder_history, export_holder_history
from .views import user_notifications, mark_notification_read, mark_all_notifications_read


# Initialize the router for viewsets
router = DefaultRouter()
router.register(r'records', RecordViewSet, basename='record') # This correctly maps /api/records/ to RecordViewSet
router.register(r'departments', DepartmentViewSet, basename='department') # Add department router

# Define urlpatterns
urlpatterns = [
    # Add router URLs first to prevent conflicts
    path('api/records/dispatch/', DispatchFileView.as_view(), name='dispatch-files'),
    path('api/records/<int:record_id>/accept/', AcceptFileView.as_view(), name='accept-file'),
    path('api/records/<int:record_id>/reject/', RejectFileView.as_view(), name='reject-file'),
    path('api/records/<int:record_id>/return/', ReturnFileView.as_view(), name='return-file'),
    path('api/records/<int:record_id>/confirm-arrival/', ConfirmArrivalView.as_view(), name='confirm-arrival'),
]

# Add router URLs
urlpatterns += router.urls

# Add remaining specific URL patterns
urlpatterns += [
    # path('api/records/', RecordListCreateView.as_view(), name='record-list-create'), # DELETE OR COMMENT OUT THIS LINE
    # The router.urls will now handle /api/records/ (list and create)

    # Use RecordSearchView for the generic search, allowing it to search by name or UPIN
    path('api/records/search/', RecordSearchView.as_view(), name='record-search'),  
    
    path('api/records/upin/<str:upin>', RecordUpdateByUPIN.as_view(), name='record-update-by-upin'),
    path('api/records/<int:pk>', RecordDetailView.as_view(), name='record-detail'),
    path('api/records/search-by-service/', search_records_by_service, name='search-by-service'),
    path('api/records/search-by-kebele/', search_records_by_kebele, name='search-by-kebele'),
    path('api/records/search-by-proof/', search_records_by_proof, name='search-by-proof'),
    path('api/records/search-by-possession/', search_records_by_possession, name='search-by-possession'),
    path('api/records/recent/', RecentRecordsView.as_view(), name='recent-records'),
    path("api/statistics/proof-of-possession", ProofOfPossessionStats.as_view(), name='proof-of-possession-stats'),
    path("api/statistics/service-of-estate", ServiceOfEstateStats.as_view(), name='service-of-estate-stats'),
    path('api/statistics/annual-income/', annual_income_by_month, name='annual-income-by-month'),
    path('api/records/<str:upin>/files/', upload_record_files, name='upload_record_files'), # <-- This one is key
    path('api/records/check-upin/<str:upin>/', check_upin, name='check-upin'),
    path('api/statistics/amount-paid/', views.amount_paid_statistics, name='amount-paid-statistics'),
    # File operations using fileId
    path("api/files/<int:fileId>/replace/", ReplaceFileView.as_view(), name="replace_file"),
    path("api/files/<int:fileId>/delete/", DeleteFileView.as_view(), name="delete-file"),

    # File upload using upin
    path("api/files/<str:upin>/upload/", UploadFileView.as_view(), name="upload-file"), # <-- This one is called by EditFile.js current impl

    # Record update using upin (This path: api/records/<str:upin>/ is also handled by RecordViewSet detail route if it were a direct match like /api/records/1/)
    # Given you have RecordUpdateByUPIN and RecordUpdateView, there's some redundancy, but we'll focus on the search first.
    path("api/records/<str:upin>/", RecordUpdateView.as_view(), name="record-update"), # <-- This is where EditFile.js PUTs data to

    # Dashboard Metrics URLs
    path('api/dashboard/daily-edits/', DailyEditCountView.as_view(), name='daily-edit-count'),
    path('api/dashboard/overdue-files/', OverdueFilesView.as_view(), name='overdue-files'),
    path('api/file-room/departments/', file_room_departments, name='file-room-departments'),
    
    # History URLs
    path('api/workflow/history/', workflow_history, name='workflow-history'),
    path('api/workflow/user-history/', user_workflow_history, name='user-workflow-history'),
    path('api/workflow/file-history/<int:record_id>/', file_workflow_history, name='file-workflow-history'),

    # Audit logs
    path('api/audit-logs/', AuditLogListView.as_view(), name='audit-logs'),
    path('api/secure-files/<int:file_id>/', secure_file_access, name='secure-file-access'),
    path('api/records/<str:upin>/holders/', record_holders, name='record-holders'),
    path('api/records/<str:upin>/checkout/', record_checkout, name='record-checkout'),
    path('api/records/<str:upin>/return/', record_return, name='record-return'),
    path('api/records/<str:upin>/holder-history/', record_holder_history, name='record-holder-history'),
    path('api/records/<str:upin>/export-history/', export_holder_history, name='export-holder-history'),
    path('api/notifications/', user_notifications, name='user-notifications'),
    path('api/notifications/<int:notification_id>/read/', mark_notification_read, name='mark-notification-read'),
    path('api/notifications/mark-all-read/', mark_all_notifications_read, name='mark-all-notifications-read'),
    
    path('api/dashboard-metrics/', dashboard_metrics, name='dashboard-metrics'),
]
